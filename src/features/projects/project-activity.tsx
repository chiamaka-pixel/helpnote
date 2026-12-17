import { projectSession } from "./project-data";

export const activityLabels: Record<string, string> = {
  project_created: "Project created", project_status: "Project status changed", project_archived: "Project archived",
  project_restored: "Project restored", milestone_completed: "Milestone completed", task_completed: "Task completed",
  documentation_added: "Project entry added", documentation_changed: "Project entry changed", issue_resolved: "Issue resolved",
};

export async function ProjectActivity({ project }: { project: string }) {
  const session = await projectSession();
  if (!session) return null;
  const { data, error } = await session.client.from("project_activity").select("id,event,created_at")
    .eq("user_id", session.owner).eq("project_id", project).order("created_at", { ascending: false }).order("id").limit(12);
  return <section className="ws-list-pane" aria-label="Automatic project activity">
    <h2>Recent activity</h2>
    {error ? <p className="ws-inline-hint">Could not load project activity.</p> : data.length ? <ul className="ws-rows">
      {data.map((item) => <li key={item.id}>{activityLabels[item.event] ?? item.event} · <time dateTime={item.created_at}>{item.created_at.slice(0, 10)}</time></li>)}
    </ul> : <p className="ws-inline-hint">No activity recorded yet.</p>}
  </section>;
}
