import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Plus, Target } from "lucide-react";
import { Alert } from "@/components/ui/feedback";
import { PageIntro, WorkspaceEmpty, WorkspaceLoading } from "@/components/workspace/shared";
import { calendarLabel } from "@/features/calendar/calendar-model";
import { archivePersonalItem, savePersonalGoal } from "@/features/personal/personal-actions";
import { personalGoalPriorities, personalGoalStatuses } from "@/features/personal/goal-model";
import { projectSession } from "@/features/projects/project-data";
import { isProjectId } from "@/features/projects/project-model";
import { WorkspaceForm, type FormField } from "@/features/projects/workspace-form";
import { workspacePage } from "@/features/projects/workspace-model";
import { projectHref } from "@/features/projects/workspace-navigation";

export const metadata: Metadata = { title: "Goals · HelpNote" };
const pageSize = 12;
const notices: Record<string, string> = { saved: "Goal saved.", archived: "Goal archived.", restored: "Goal restored." };

async function GoalsContent({ searchParams }: Pick<PageProps<"/goals">, "searchParams">) {
  const [params, session] = await Promise.all([searchParams, projectSession()]);
  if (!session) redirect("/login");
  const archived = params.view === "archive";
  const page = workspacePage(params.page);
  const start = (page - 1) * pageSize;
  const query = session.client.from("personal_goals").select("*").eq("user_id", session.owner);
  const result = await (archived ? query.not("archived_at", "is", null) : query.is("archived_at", null))
    .order("target_on", { nullsFirst: false }).order("id").range(start, start + pageSize);
  const goals = result.data?.slice(0, pageSize) ?? [];
  const editedId = typeof params.edit === "string" && isProjectId(params.edit) ? params.edit : "";
  const edited = !archived ? goals.find(({ id }) => id === editedId) : undefined;
  const formOpen = params.new === "1" || Boolean(edited);
  const [tasks, milestones] = formOpen ? await Promise.all([
    session.client.from("tasks").select("id,title").eq("user_id", session.owner).order("title").limit(120),
    session.client.from("project_milestones").select("id,title").eq("user_id", session.owner).is("archived_at", null).order("title").limit(120),
  ]) : [null, null];
  const options = (items: { id: string; title: string }[] | null | undefined, current: string | null | undefined) => {
    const list = Object.fromEntries((items ?? []).map(({ id, title }) => [id, title]));
    if (current && !Object.hasOwn(list, current)) list[current] = "Currently linked record";
    return list;
  };
  const fields: FormField[] = [
    { name: "title", label: "Goal", required: true, max: 180 },
    { name: "status", label: "Status", options: personalGoalStatuses, required: true },
    { name: "priority", label: "Priority", options: personalGoalPriorities, required: true },
    { name: "starts_on", label: "Start date", type: "date" },
    { name: "target_on", label: "Target date", type: "date" },
    { name: "description", label: "Description", type: "textarea", max: 4000 },
    { name: "success_criteria", label: "Success criteria", type: "textarea", max: 2000 },
    { name: "progress_notes", label: "Progress notes", type: "textarea", max: 4000 },
    { name: "task_id", label: "Linked task", options: options(tasks?.data, edited?.task_id) },
    { name: "milestone_id", label: "Linked milestone", options: options(milestones?.data, edited?.milestone_id) },
  ];
  const pageHref = (number: number) => `/goals?view=${archived ? "archive" : "active"}&page=${number}`;
  return <div className="ws-page">
    <PageIntro title="Goals" description="Set personal objectives, define what success looks like, and record progress."
      aside={<Link className="hn-button" href="/goals?new=1"><Plus aria-hidden="true" />New goal</Link>} />
    <div className="ws-inline-actions">
      <Link className="hn-button" data-variant={archived ? "ghost" : "secondary"} href="/goals">Active view</Link>
      <Link className="hn-button" data-variant={archived ? "secondary" : "ghost"} href="/goals?view=archive">Archived</Link>
    </div>
    {typeof params.notice === "string" && notices[params.notice] && <p role="status">{notices[params.notice]}</p>}
    {result.error ? <Alert tone="error" title="Could not load goals." announce="assertive" /> : <>
      {formOpen && (tasks?.error || milestones?.error ? <Alert tone="error" title="Could not load selectable links. Reload before changing this goal." announce="assertive" />
        : <WorkspaceForm action={savePersonalGoal.bind(null, edited?.id ?? crypto.randomUUID(), edited?.updated_at ?? null)}
          fields={fields} heading={edited ? "Edit goal" : "New goal"} submit="Save goal"
          initial={edited ?? { status: "active", priority: "Normal" }} />)}
      {editedId && !edited && <Alert tone="error" title="This goal is unavailable on this page." announce="polite" />}
      {goals.length === 0 ? <WorkspaceEmpty icon={Target} title={archived ? "No archived goals" : "No goals yet"}>Set a goal to track what matters.</WorkspaceEmpty>
        : <div className="ws-personal-records">{goals.map((goal) => <section className="ws-surface ws-personal-record" key={goal.id}>
          <div className="ws-pane-head"><h2>{goal.title}</h2><span className="ws-session-label">{personalGoalStatuses[goal.status]}</span></div>
          <p className="ws-inline-hint">{goal.priority} priority{goal.target_on && <> · Target {calendarLabel(goal.target_on)}</>}
            {goal.completed_on && <> · Completed {calendarLabel(goal.completed_on)}</>}</p>
          {goal.description && <p className="ws-personal-description">{goal.description}</p>}
          {goal.success_criteria && <><h3>Success criteria</h3><p className="ws-personal-description">{goal.success_criteria}</p></>}
          {goal.progress_notes && <><h3>Progress notes</h3><p className="ws-personal-description">{goal.progress_notes}</p></>}
          <div className="ws-inline-actions">
            {goal.task_id && <Link className="hn-button" data-variant="ghost" href={`/tasks?id=${goal.task_id}`}>Linked task</Link>}
            {goal.milestone_id && goal.milestone_project_id && <Link className="hn-button" data-variant="ghost"
              href={projectHref(goal.milestone_project_id, "roadmap")}>Project roadmap</Link>}
            {!goal.archived_at && <Link className="hn-button" data-variant="outline" href={`${pageHref(page)}&edit=${goal.id}`}>Edit goal</Link>}
          </div>
          <WorkspaceForm action={archivePersonalItem.bind(null, "personal_goals", goal.id, goal.updated_at, !goal.archived_at)}
            fields={[]} heading="Goal archive" submit={goal.archived_at ? "Restore goal" : "Archive goal"} />
        </section>)}</div>}
      <nav aria-label="Goal pages" className="ws-inline-actions">
        {page > 1 && <Link className="hn-button" data-variant="outline" href={pageHref(page - 1)}>Previous page</Link>}
        {(result.data?.length ?? 0) > pageSize && <Link className="hn-button" data-variant="outline" href={pageHref(page + 1)}>Next page</Link>}
      </nav>
    </>}
  </div>;
}

export default function GoalsPage(props: PageProps<"/goals">) {
  return <Suspense fallback={<WorkspaceLoading />}><GoalsContent searchParams={props.searchParams} /></Suspense>;
}
