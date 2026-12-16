import "server-only";
import { result } from "@/lib/supabase/workspace-data";
import { projectSession } from "@/features/projects/project-data";
import { directorySearch, directoryTables, type DirectoryFilters, type DirectoryKind } from "./directory-model";

export const directorySession = projectSession;
type Session = NonNullable<Awaited<ReturnType<typeof directorySession>>>;
const pageSize = 20;

export async function listDirectory({ client, owner }: Session, filters: DirectoryFilters) {
  let query = client.from(directoryTables[filters.kind]).select("id,name,category,detail,city")
    .eq("user_id", owner);
  query = filters.archived ? query.not("archived_at", "is", null) : query.is("archived_at", null);
  if (filters.q) {
    const search = directorySearch(filters.q);
    if (!search) return { rows: [], more: false };
    query = query.textSearch("search_document", search, { config: "simple" });
  }
  const start = (filters.page - 1) * pageSize;
  const rows = result(await query.order("normalized_name").order("id").range(start, start + pageSize));
  return { rows: rows.slice(0, pageSize), more: rows.length > pageSize };
}

export async function directoryOverview({ client, owner }: Session) {
  const [contacts, organizations] = await Promise.all([
    client.from("professional_contacts").select("id", { count: "exact", head: true })
      .eq("user_id", owner).is("archived_at", null),
    client.from("organizations").select("id", { count: "exact", head: true })
      .eq("user_id", owner).is("archived_at", null),
  ]);
  if (contacts.error || organizations.error || contacts.count == null || organizations.count == null) {
    throw new Error("Could not open the Career overview.");
  }
  return { contacts: contacts.count, organizations: organizations.count };
}

export async function readDirectoryRecord({ client, owner }: Session, kind: DirectoryKind, id: string) {
  const { data, error } = await client.from(directoryTables[kind]).select("*").eq("user_id", owner).eq("id", id).maybeSingle();
  if (error) throw new Error("Could not open the directory record.");
  return data;
}

export async function directoryDuplicates({ client, owner }: Session, kind: DirectoryKind, id: string, name: string, email: string) {
  const lookup = (field: "normalized_name" | "normalized_email", value: string) =>
    client.from(directoryTables[kind]).select("id,name,archived_at").eq("user_id", owner).neq("id", id)
      .eq(field, value).order("id").limit(5);
  const [matches, sameEmail] = await Promise.all([
    lookup("normalized_name", name), email ? lookup("normalized_email", email) : null,
  ]);
  return [...new Map([...result(matches), ...(sameEmail ? result(sameEmail) : [])].map((row) => [row.id, row])).values()];
}

export async function directoryAffiliations({ client, owner }: Session, kind: DirectoryKind, id: string, search: string) {
  const key = kind === "contacts" ? "contact_id" : "organization_id";
  const otherKey = kind === "contacts" ? "organization_id" : "contact_id";
  const otherTable = kind === "contacts" ? "organizations" : "professional_contacts";
  const edges = result(await client.from("contact_affiliations").select("contact_id,organization_id")
    .eq("user_id", owner).eq(key, id).order(otherKey).limit(100));
  const existing = edges.map((edge) => edge[otherKey]);

  let selection = client.from(otherTable).select("id,name").eq("user_id", owner).is("archived_at", null);
  if (search) {
    const tokens = directorySearch(search);
    if (tokens) selection = selection.textSearch("search_document", tokens, { config: "simple" });
    else return { linked: await linkedRecords(), candidates: [] };
  }
  const [linked, candidates] = await Promise.all([
    linkedRecords(),
    selection.order("normalized_name").order("id").limit(50),
  ]);
  const linkedIds = new Set(existing);
  return { linked, candidates: result(candidates).filter((record) => !linkedIds.has(record.id)) };

  async function linkedRecords() {
    if (!existing.length) return [];
    return result(await client.from(otherTable).select("id,name,archived_at").eq("user_id", owner)
      .in("id", existing).order("normalized_name").order("id"));
  }
}
