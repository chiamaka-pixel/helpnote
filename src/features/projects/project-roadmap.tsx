import { randomUUID } from "node:crypto";
import Link from "next/link";
import { PageIntro } from "@/components/workspace/shared";
import type { Row } from "@/lib/supabase/database";
import { archiveMilestone, saveMilestone } from "./milestone-actions";
import { projectSession } from "./project-data";
import { ProjectLoadError } from "./project-error";
import { isProjectId, projectPriorities, type ProjectParams } from "./project-model";
import { WorkspaceForm, type FormField } from "./workspace-form";
import { milestoneStatuses, workspacePage, workspacePageSize } from "./workspace-model";
import { ProjectPager, projectHref } from "./workspace-navigation";

const fields: FormField[] = [
  { name: "title", label: "Milestone title", required: true, max: 160 },
  { name: "phase", label: "Development phase", max: 120 },
  { name: "status", label: "Status", required: true, options: milestoneStatuses },
  { name: "priority", label: "Priority", required: true, options: projectPriorities },
  { name: "position", label: "Display position", type: "number" },
  { name: "start_date", label: "Planned start", type: "date" },
  { name: "target_date", label: "Target completion", type: "date" },
  { name: "completed_on", label: "Actual completion", type: "date" },
  { name: "description", label: "Description", type: "textarea" },
  { name: "criteria", label: "Completion criteria", type: "textarea" },
];

export async function ProjectRoadmap({ project, query }: { project: Row<"projects">; query: ProjectParams }) {
  const session = await projectSession();
  if (!session) return <ProjectLoadError />;
  const page = workspacePage(query.page);
  const archived = query.archived === "1";
  const timeline = query.layout === "timeline";
  const params: Record<string, string> = { ...(timeline && { layout: "timeline" }), ...(archived && { archived: "1" }) };
  const href = (changes: Record<string, string> = {}) => projectHref(project.id, "roadmap", { ...params, ...changes });
  const base = () => session.client.from("project_milestones").select("*").eq("project_id", project.id).eq("user_id", session.owner);
  const listing = archived ? base().not("archived_at", "is", null) : base().is("archived_at", null);
  const listed = timeline ? listing.order("target_date", { nullsFirst: false }) : listing.order("position");
  const editId = typeof query.milestone === "string" && isProjectId(query.milestone) ? query.milestone : null;
  const start = (page - 1) * workspacePageSize;
  const [{ data, error }, selected] = await Promise.all([
    listed.order("id").range(start, start + workspacePageSize),
    editId ? base().eq("id", editId).maybeSingle() : null,
  ]);
  if (error || selected?.error || !data) return <ProjectLoadError title="Could not load the roadmap." />;
  const shown = data.slice(0, workspacePageSize);
  const linked = shown.length ? await session.client.from("tasks").select("id,title,milestone_id,status")
    .eq("user_id", session.owner).eq("project_id", project.id).in("milestone_id", shown.map(({ id }) => id))
    .order("position").order("id").limit(36) : null;
  const editing = selected?.data;
  const creating = query.new === "1" && !project.archived_at;
  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Africa/Lagos" }).format(new Date());
  const notices: Record<string, string> = {
    "milestone-created": "Milestone created.", "milestone-saved": "Milestone saved.",
    "milestone-archived": "Milestone archived.", "milestone-restored": "Milestone restored.",
    "template-applied": "Template applied. Review and edit the suggested milestones.",
  };

  return <>
    <PageIntro title={`Roadmap · ${project.title}`} aside={!project.archived_at &&
      <Link className="hn-button" href={href({ new: "1" })}>New milestone</Link>} />
    {typeof query.notice === "string" && Object.hasOwn(notices, query.notice) && <p role="status">{notices[query.notice]}</p>}
    <nav className="ws-inline-actions" aria-label="Roadmap views">
      <Link className="hn-button" data-variant="outline" href={href({ layout: "list" })} aria-current={!timeline ? "page" : undefined}>List</Link>
      <Link className="hn-button" data-variant="outline" href={href({ layout: "timeline" })} aria-current={timeline ? "page" : undefined}>Timeline</Link>
      <Link className="hn-button" data-variant="ghost" href={href({ archived: archived ? "0" : "1" })}>{archived ? "Current milestones" : "Archived milestones"}</Link>
    </nav>
    {(creating || editing && !editing.archived_at && !project.archived_at) && <WorkspaceForm
      key={editing?.id ?? "new"} action={saveMilestone.bind(null, project.id, editing?.id ?? randomUUID(), editing?.updated_at ?? null)}
      initial={editing ?? { status: "not_started", priority: "Normal", position: (data.at(-1)?.position ?? 0) + 10 }}
      fields={fields} heading={editing ? "Edit milestone" : "New milestone"} submit="Save milestone" />}
    {editing && !project.archived_at && <details className="hn-workspace-record">
      <summary>{editing.archived_at ? "Restore milestone…" : "Archive milestone…"}</summary>
      <WorkspaceForm action={archiveMilestone.bind(null, project.id, editing.id, editing.updated_at, Boolean(editing.archived_at))}
        fields={[]} heading="" submit={editing.archived_at ? "Confirm restore" : "Confirm archive"} />
    </details>}
    {editId && !editing && <p role="status">Milestone unavailable.</p>}
    <section className="ws-list-pane" aria-label="Milestones">
      {data.length === 0 ? <p className="ws-inline-hint">{archived ? "No archived milestones." : "No milestones in this view."}</p>
        : <ul className={timeline ? "ws-rows hn-roadmap-timeline" : "ws-rows"}>{shown.map((item) => <li key={item.id}>
          <Link href={href({ milestone: item.id })}>{timeline && <span className="hn-roadmap-date">{item.target_date ?? "Unscheduled"}</span>}<span className="ws-project-index-text">
            <strong>{item.title}</strong>
            <small>{[item.phase, milestoneStatuses[item.status], item.priority, item.start_date && `Starts ${item.start_date}`,
              item.target_date ? `Target ${item.target_date}` : "Unscheduled", item.completed_on && `Completed ${item.completed_on}`,
              !archived && item.target_date && item.target_date < today && !["completed", "cancelled"].includes(item.status) && "Overdue",
            ].filter(Boolean).join(" · ")}</small>
            {item.description && <small>{item.description}</small>}
          </span></Link>
          {!!linked?.data?.some((task) => task.milestone_id === item.id) && <ul className="hn-roadmap-tasks">
            {linked.data.filter((task) => task.milestone_id === item.id).map((task) => <li key={task.id}>
              <Link href={projectHref(project.id, "kanban", { task: task.id })}>{task.title} · {task.status === "completed" ? "Done" : "Open"}</Link>
            </li>)}
          </ul>}
          <Link href={projectHref(project.id, "kanban", { filter_milestone: item.id })}>View linked tasks for {item.title}</Link>
        </li>)}</ul>}
    </section>
    <ProjectPager project={project.id} section="roadmap" page={page} more={data.length > workspacePageSize} params={params} />
  </>;
}
