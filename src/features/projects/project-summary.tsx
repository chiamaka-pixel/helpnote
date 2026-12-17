import Link from "next/link";
import { ProjectActivity } from "./project-activity";
import { projectSession } from "./project-data";
import { projectHref, type ProjectSection } from "./workspace-navigation";
import { githubRepository, type EntryKind } from "./entry-model";

type SummaryItem = { id: string; title: string };
export type ProjectWorkspaceSummary = {
  task_total: number; task_done: number; open_issues: number;
  next_milestone: (SummaryItem & { target_date: string }) | null;
  milestones: (SummaryItem & { target_date: string; status: string })[];
  tasks_due: (SummaryItem & { due_date: string })[];
  blockers: SummaryItem[];
  documents: (SummaryItem & { kind: EntryKind })[];
  repositories: (SummaryItem & { url: string })[];
};
const sections = { overview: "overview", research: "research", requirement: "requirements", engineering: "engineering", decision: "engineering" } as const;

export async function ProjectSummary({ id }: { id: string }) {
  const session = await projectSession();
  if (!session) return null;
  const { data, error } = await session.client.rpc("project_workspace_summary", { p_project: id });
  if (error || !data) return <p role="status">Could not load the project summary.</p>;
  const lists = [
    { title: "Scheduled milestones", items: data.milestones.map((item) => ({
      ...item, href: projectHref(id, "roadmap", { milestone: item.id }), date: item.target_date,
    })) },
    { title: "Task deadlines", items: data.tasks_due.map((item) => ({
      ...item, href: projectHref(id, "kanban", { task: item.id }), date: item.due_date,
    })) },
    { title: "Current blockers", items: data.blockers.map((item) => ({ ...item, href: projectHref(id, "kanban", { task: item.id }), date: "" })) },
    { title: "Recent documentation", items: data.documents.map((item) => ({
      ...item, href: projectHref(id, (sections[item.kind as keyof typeof sections] ?? "overview") as ProjectSection, { entry: item.id }), date: "",
    })) },
    { title: "Repositories", items: data.repositories.map((item) => ({
      ...item, href: githubRepository(item.url)?.url ?? projectHref(id, "resources", { entry: item.id }), date: "",
    })) },
  ];
  return <>
    <div className="ws-inline-actions">
      <Link className="hn-button" data-variant="outline" href={projectHref(id, "kanban")}>{data.task_done} of {data.task_total} tasks complete</Link>
      <Link className="hn-button" data-variant="outline" href={projectHref(id, "issues")}>{data.open_issues} open issues</Link>
    </div>
    {data.next_milestone && <p className="ws-inline-hint">Next milestone · <Link
      href={projectHref(id, "roadmap", { milestone: data.next_milestone.id })}>{data.next_milestone.title}</Link>
      {" · "}<time dateTime={data.next_milestone.target_date}>{data.next_milestone.target_date}</time>
    </p>}
    <div className="hn-project-board">
      {lists.map(({ title, items }) => <section key={title} className="ws-list-pane">
        <div className="ws-pane-head"><h2>{title}</h2></div>
        {items.length ? <ul className="ws-rows">{items.map((item) => <li key={item.id}><Link href={item.href}>{item.title}
          {item.date && <time dateTime={item.date}> · {item.date}</time>}</Link></li>)}</ul>
          : <p className="ws-inline-hint">No records in this summary.</p>}
      </section>)}
    </div>
    <ProjectActivity project={id} />
  </>;
}
