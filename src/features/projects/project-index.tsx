import Form from "next/form";
import Link from "next/link";
import { Plus, Folder } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormLabel, TextInput } from "@/components/ui/fields";
import { PageIntro, WorkspaceEmpty } from "@/components/workspace/shared";
import { listProjects } from "./project-data";
import { ProjectSelect } from "./project-form";
import { commercialStatuses, developmentStatuses, projectListHref, projectPriorities, projectSorts, projectTypes, type readProjectFilters } from "./project-model";

export function ProjectIndex({ filters, result }: {
  filters: ReturnType<typeof readProjectFilters>;
  result: Awaited<ReturnType<typeof listProjects>>;
}) {
  return <div className="ws-page">
    <PageIntro title="Projects" description="Organize projects and the notes and tasks that belong to them."
      aside={<Link className="hn-button" href="/projects/new"><Plus aria-hidden="true" /> New project</Link>} />
    <nav className="ws-inline-actions" aria-label="Project views">
      <Link className="hn-button" data-variant={filters.archived ? "ghost" : "outline"}
        aria-current={!filters.archived ? "page" : undefined} href={projectListHref({ ...filters, archived: false })}>Active</Link>
      <Link className="hn-button" data-variant={filters.archived ? "outline" : "ghost"}
        aria-current={filters.archived ? "page" : undefined} href={projectListHref({ ...filters, archived: true })}>Archived</Link>
    </nav>
    <Form action="/projects" className="ws-form" aria-label="Search and filter projects" key={projectListHref(filters)}>
      {filters.archived && <input type="hidden" name="view" value="archived" />}
      <div className="ws-form-grid">
        <div className="ws-field ws-field-full"><FormLabel htmlFor="project-query">Search projects</FormLabel>
          <TextInput id="project-query" name="q" type="search" defaultValue={filters.q} maxLength={160} placeholder="Name, description or industry" /></div>
        <ProjectSelect name="project_type" label="Project type" empty="All types" options={projectTypes} value={filters.project_type ?? ""} />
        <ProjectSelect name="development_status" label="Development status" empty="All development statuses" options={developmentStatuses} value={filters.development_status ?? ""} />
        <ProjectSelect name="commercial_status" label="Commercial status" empty="All commercial statuses" options={commercialStatuses} value={filters.commercial_status ?? ""} />
        <ProjectSelect name="priority" label="Priority" empty="All priorities" options={projectPriorities} value={filters.priority ?? ""} />
        <ProjectSelect name="sort" label="Sort by" options={projectSorts} value={filters.sort} />
      </div>
      <div className="ws-inline-actions"><Button type="submit" variant="outline">Apply filters</Button>
        <Link href={filters.archived ? "/projects?view=archived" : "/projects"} className="hn-button" data-variant="ghost">Clear filters</Link></div>
    </Form>
    <section className="ws-list-pane" aria-labelledby="project-list-title">
      <div className="ws-pane-head"><h2 id="project-list-title">{filters.archived ? "Archived projects" : "Active projects"}</h2></div>
      {result.rows.length ? <ul className="ws-rows ws-project-index">{result.rows.map((project) => {
        const status = project.development_status ? developmentStatuses[project.development_status] : `Legacy status · ${project.status}`;
        return <li key={project.id}><Link href={`/projects/${project.id}`}>
          <Folder size={17} aria-hidden="true" />
          <span className="ws-project-index-text">
            <strong>{project.title}</strong>
            {project.working_name && <span className="ws-project-description-preview">{project.working_name}</span>}
            <small>{[project.project_type && projectTypes[project.project_type], status, project.priority && `${project.priority} priority`,
              project.target_date && `Target ${project.target_date}`].filter(Boolean).join(" · ")}</small>
          </span>
        </Link></li>;
      })}</ul> : <WorkspaceEmpty icon={Folder} title="No projects in this view">
        {filters.q || filters.project_type || filters.development_status || filters.commercial_status || filters.priority || filters.page > 1
          ? "Clear the filters or return to the first page." : filters.archived ? "Archived projects will appear here." : "Create a project to group your work."}
      </WorkspaceEmpty>}
      {(filters.page > 1 || result.hasNext) && <nav className="ws-inline-actions hn-project-pagination" aria-label="Project pages">
        {filters.page > 1 && <Link className="hn-button" data-variant="outline" href={projectListHref(filters, filters.page - 1)}>Previous</Link>}
        <span aria-current="page">Page {filters.page}</span>
        {result.hasNext && <Link className="hn-button" data-variant="outline" href={projectListHref(filters, filters.page + 1)}>Next</Link>}
      </nav>}
    </section>
  </div>;
}
