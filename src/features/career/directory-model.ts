import { projectSearchQuery } from "../projects/project-model";

export const directoryTables = { organizations: "organizations", contacts: "professional_contacts" } as const;
export type DirectoryKind = keyof typeof directoryTables;

export const directoryLimits = {
  name: 140, category: 100, detail: 140, city: 100, email: 254, phone: 60, website: 500, notes: 8000,
};
export type DirectoryFields = Record<keyof typeof directoryLimits, string>;

export function readDirectoryFields(form: FormData): { values: DirectoryFields } | { error: string } {
  const values = Object.fromEntries(Object.keys(directoryLimits).map((key) => {
    const value = form.get(key);
    return [key, typeof value === "string" ? value.trim() : ""];
  })) as DirectoryFields;
  if (!values.name) return { error: "Enter a name." };
  if ((Object.keys(directoryLimits) as (keyof DirectoryFields)[]).some((key) => values[key].length > directoryLimits[key])) {
    return { error: "Shorten the field that exceeds its length limit." };
  }
  if (values.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) return { error: "Enter a valid email address." };
  if (values.website) {
    try {
      const url = new URL(values.website);
      if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) throw new Error();
      values.website = url.href;
      if (values.website.length > directoryLimits.website) throw new Error();
    } catch {
      return { error: "Enter a complete HTTP or HTTPS website address." };
    }
  }
  return { values };
}

export type DirectoryFilters = { kind: DirectoryKind; archived: boolean; q: string; page: number };

export function readDirectoryFilters(params: Record<string, string | string[] | undefined>): DirectoryFilters {
  const page = typeof params.page === "string" ? Number(params.page) : 1;
  return {
    kind: params.kind === "organizations" ? "organizations" : "contacts", archived: params.view === "archived",
    q: typeof params.q === "string" ? params.q.trim().slice(0, 160) : "",
    page: Number.isInteger(page) && page > 0 && page <= 250 ? page : 1,
  };
}

export function directoryHref({ kind, archived, q, page }: DirectoryFilters) {
  const search = new URLSearchParams({ kind });
  if (archived) search.set("view", "archived");
  if (q) search.set("q", q);
  if (page > 1) search.set("page", String(page));
  return `/career/people?${search}`;
}

export const directorySearch = projectSearchQuery;
