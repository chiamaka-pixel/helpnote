import Link from "next/link";
import { PageIntro } from "@/components/workspace/shared";
import type { Row } from "@/lib/supabase/database";
import { ProjectArchiveControl } from "./project-form";
import { commercialStatuses, developmentStatuses, projectTypes } from "./project-model";
import { ProjectRelationships } from "./project-relationships";

const notices: Record<string, string> = { created: "Project created.", saved: "Project saved.", archived: "Project archived.", restored: "Project restored." };

export function ProjectDetail({ project, notice, progress }: { project: Row<"projects">; notice: string; progress: string }) {
  const archived = Boolean(project.archived_at);
  const facts = [
    ["Project type", project.project_type ? projectTypes[project.project_type] : "Not set"],
    ["Industry or category", project.industry ?? "Not set"],
    ["Development status", project.development_status ? developmentStatuses[project.development_status] : `Not set (legacy: ${project.status})`],
    ["Commercial status", project.commercial_status ? commercialStatuses[project.commercial_status] : "Not assessed"],
    ["Priority", project.priority ?? "Not set"],
    ["Start date", project.start_date ?? "Not set"],
    ["Target date", project.target_date ?? "Not set"],
    ["Created", project.created_at.slice(0, 10)],
    ["Last updated", project.updated_at.slice(0, 10)],
    ["Progress", progress],
  ];
  return <div className="ws-page">
    <Link className="hn-button" data-variant="ghost" href={archived ? "/projects?view=archived" : "/projects"}>Back to projects</Link>
    <PageIntro title={project.title} description={project.working_name ?? undefined}
      aside={<Link className="hn-button" data-variant="outline" href={`/projects/${project.id}?edit=1`}>Edit project</Link>} />
    {Object.hasOwn(notices, notice) && <p role="status" className="ws-inline-hint">{notices[notice]}</p>}
    <section className="ws-detail-pane ws-project-detail" aria-label="Project overview">
      {archived && <p className="ws-inline-hint">Archived project</p>}
      {project.description && <p className="ws-project-description">{project.description}</p>}
      <dl className="hn-project-facts">{facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      <ProjectArchiveControl key={project.updated_at} id={project.id} archived={archived} version={project.updated_at} />
    </section>
    <ProjectRelationships id={project.id} archived={archived} />
  </div>;
}
