"use server";

import { projectSession } from "@/features/projects/project-data";

type SharedSearchGroup = "captures" | "people" | "all";
type SearchMatch = { id: string; title: string; text: string; href: string };

const perTypeLimit = 10;

export async function searchSharedResults(query: string, scope: SharedSearchGroup) {
  const term = typeof query === "string" ? query.trim().slice(0, 120).replace(/[\\%_*]/g, "\\$&") : "";
  if (!term || !["captures", "people", "all"].includes(scope)) {
    return { captures: [], people: [], unavailable: false };
  }
  const session = await projectSession();
  if (!session) return { captures: [], people: [], unavailable: true };
  const { client, owner } = session;
  const like = `%${term}%`;
  const [titles, bodies, organizations, contacts] = await Promise.all([
    scope === "people" ? null : client.from("capture_items").select("id,title,body")
      .eq("user_id", owner).is("archived_at", null).ilike("title", like).order("updated_at", { ascending: false }).limit(perTypeLimit),
    scope === "people" ? null : client.from("capture_items").select("id,title,body")
      .eq("user_id", owner).is("archived_at", null).ilike("body", like).order("updated_at", { ascending: false }).limit(perTypeLimit),
    scope === "captures" ? null : client.from("organizations").select("id,name,category")
      .eq("user_id", owner).is("archived_at", null).ilike("name", like).order("name").limit(perTypeLimit),
    scope === "captures" ? null : client.from("professional_contacts").select("id,name,category")
      .eq("user_id", owner).is("archived_at", null).ilike("name", like).order("name").limit(perTypeLimit),
  ]);
  const captures = new Map<string, SearchMatch>();
  for (const record of [...(titles?.data ?? []), ...(bodies?.data ?? [])]) {
    captures.set(record.id, {
      id: record.id, title: record.title || "Untitled capture", text: record.body, href: `/capture?open=${record.id}`,
    });
  }
  const people = [
    ...(organizations?.data ?? []).map(({ id, name, category }) => ({ id, title: name, text: category || "Organization", href: `/career/people/organizations/${id}` })),
    ...(contacts?.data ?? []).map(({ id, name, category }) => ({ id, title: name, text: category || "Professional contact", href: `/career/people/contacts/${id}` })),
  ];
  return {
    captures: [...captures.values()].slice(0, perTypeLimit),
    people,
    unavailable: [titles, bodies, organizations, contacts].some((result) => Boolean(result?.error)),
  };
}
