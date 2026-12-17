export const integrationGroups = ["jobs", "events", "education", "documents", "business"] as const;
export type IntegrationGroup = typeof integrationGroups[number];
export type IntegrationScope = IntegrationGroup | "all";
export type IntegrationRecord = { group_key: string; record_kind: string; record_id: string; title: string; detail: string };
export type IntegrationDate = { record_kind: string; record_id: string; title: string; day: string; label: string };
export type IntegrationMatch = { id: string; title: string; text: string; href: string };
export type IntegrationMatches = Record<IntegrationGroup, IntegrationMatch[]>;
export const emptyMatches = (): IntegrationMatches => ({ jobs: [], events: [], education: [], documents: [], business: [] });

const routes: Record<string, [string, string?]> = {
  opportunity: ["/career/jobs", "opportunities"],
  application: ["/career/jobs", "applications"],
  outreach: ["/career/jobs/activity", "outreach"],
  interview: ["/career/jobs/activity", "interviews"],
  event: ["/career/events"],
  term: ["/career/education", "terms"],
  course: ["/career/education", "courses"],
  activity: ["/career/education", "activities"],
  placement: ["/career/education", "placements"],
  logbook: ["/career/education", "logbook"],
  learning: ["/career/toolkit", "learning"],
  snippet: ["/career/toolkit", "snippets"],
  cv: ["/career/cv"],
  client: ["/studio/freelance", "clients"],
  engagement: ["/studio/freelance", "engagements"],
  commercial_document: ["/studio/freelance", "documents"],
  freelance_activity: ["/studio/freelance", "activities"],
  invoice: ["/studio/invoices", "invoices"],
};

export function recordHref(kind: string, id: string, title?: string) {
  if (!Object.hasOwn(routes, kind) || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) return null;
  const [path, view] = routes[kind];
  const params = new URLSearchParams();
  if (view) params.set("view", view);
  // Job Tracker's list also accepts a text filter; include it for list-first navigation.
  params.set("id", id);
  if ((kind === "opportunity" || kind === "application") && title) params.set("q", title.slice(0, 120));
  return path + "?" + params.toString();
}

export function groupMatches(rows: IntegrationRecord[]) {
  const groups = emptyMatches();
  let limited = false;
  for (const row of rows) {
    const group = integrationGroups.find((value) => value === row.group_key);
    const href = recordHref(row.record_kind, row.record_id, row.title);
    if (!group || !href) continue;
    if (groups[group].length >= 15) { limited = true; continue; }
    groups[group].push({ id: row.record_kind + ":" + row.record_id, title: row.title, text: row.detail, href });
  }
  return { groups, limited };
}

export function dateLinks(rows: IntegrationDate[]) {
  return rows.flatMap(row => {
    const href = recordHref(row.record_kind, row.record_id, row.title);
    return href ? [{ key: [row.record_kind, row.record_id, row.day, row.label].join(":"), title: row.title, day: row.day, label: row.label, href }] : [];
  });
}
export type LinkedDate = ReturnType<typeof dateLinks>[number];
