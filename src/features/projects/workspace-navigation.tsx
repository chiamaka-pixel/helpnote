import Link from "next/link";

export const projectSections = { overview: "Overview", research: "Research", requirements: "Requirements", engineering: "Engineering",
  roadmap: "Roadmap", kanban: "Kanban", issues: "Issues", journal: "Journal", commercial: "Commercial", resources: "Resources" } as const;
export type ProjectSection = keyof typeof projectSections;

export function projectHref(project: string, section: ProjectSection, params?: Record<string, string>) {
  const query = new URLSearchParams(params);
  if (section !== "overview") query.set("section", section);
  return `/projects/${project}${query.size ? "?" + query : ""}`;
}

export function WorkspaceNavigation({ project, section }: { project: string; section: ProjectSection }) {
  return <nav className="ws-inline-actions hn-project-navigation" aria-label="Project sections">
    {(Object.keys(projectSections) as ProjectSection[]).map((key) => <Link key={key}
      className="hn-button" data-variant={key === section ? "outline" : "ghost"} aria-current={key === section ? "page" : undefined}
      href={projectHref(project, key)}>{projectSections[key]}</Link>)}
  </nav>;
}

export function ProjectPager({ project, section, page, more, params }: {
  project: string; section: ProjectSection; page: number; more: boolean; params?: Record<string, string>;
}) {
  if (page === 1 && !more) return null;
  return <nav className="ws-inline-actions hn-project-pagination" aria-label="Section pages">
    {page > 1 && <Link className="hn-button" data-variant="outline" href={projectHref(project, section, { ...params, page: String(page - 1) })}>Previous</Link>}
    <span aria-current="page">Page {page}</span>
    {more && <Link className="hn-button" data-variant="outline" href={projectHref(project, section, { ...params, page: String(page + 1) })}>Next</Link>}
  </nav>;
}
