import "server-only";
import { cache } from "react";
import { isWorkspaceOwner } from "@/lib/supabase/config";
import { serverSupabase } from "@/lib/supabase/server";
import { allRows, result } from "@/lib/supabase/workspace-data";
import { isProjectId, projectPageSize, projectSearchQuery, type readProjectFilters } from "./project-model";

export const projectSession = cache(async (writable = false) => {
  const client = await serverSupabase(writable);
  const { data: { user } } = await client.auth.getUser();
  return user && isWorkspaceOwner(user) ? { client, owner: user.id } : null;
});

export async function activeProjectSession(project: string) {
  if (!isProjectId(project)) return null;
  const session = await projectSession(true);
  if (!session) return null;
  const { data } = await session.client.from("projects").select("id")
    .eq("id", project).eq("user_id", session.owner).is("archived_at", null).maybeSingle();
  return data ? session : null;
}

export async function listProjects({ client, owner }: NonNullable<Awaited<ReturnType<typeof projectSession>>>,
  filters: ReturnType<typeof readProjectFilters>) {
  let query = client.from("projects")
    .select("id,title,working_name,status,project_type,development_status,priority,target_date")
    .eq("user_id", owner);
  query = filters.archived ? query.not("archived_at", "is", null) : query.is("archived_at", null);
  for (const key of ["project_type", "development_status", "commercial_status", "priority"] as const) {
    const value = filters[key];
    if (value) query = query.eq(key, value);
  }
  if (filters.q) {
    const search = projectSearchQuery(filters.q);
    if (!search) return { rows: [], hasNext: false };
    query = query.textSearch("search_document", search, { config: "simple" });
  }
  if (filters.sort === "name") query = query.order("title");
  else if (filters.sort === "target") query = query.order("target_date", { nullsFirst: false });
  else query = query.order("updated_at", { ascending: false });

  const start = (filters.page - 1) * projectPageSize;
  const rows = result(await query.order("id").range(start, start + projectPageSize));
  return { rows: rows.slice(0, projectPageSize), hasNext: rows.length > projectPageSize };
}

export async function projectOptions() {
  const session = await projectSession();
  if (!session) return [];
  return allRows((from, to) => session.client.from("projects").select("id,title,archived_at")
    .eq("user_id", session.owner).order("title").order("id").range(from, to));
}

export async function projectSummary() {
  const session = await projectSession();
  if (!session) return { items: [], count: 0 };
  const response = await session.client.from("projects").select("id,title", { count: "exact" })
    .eq("user_id", session.owner).eq("status", "Active").is("archived_at", null)
    .order("created_at", { ascending: false }).order("id").limit(3);
  return { items: result(response), count: response.count ?? 0 };
}
