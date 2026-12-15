import { randomUUID } from "node:crypto";
import Form from "next/form";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { FormLabel, Select } from "@/components/ui/fields";
import { PageIntro } from "@/components/workspace/shared";
import type { Row } from "@/lib/supabase/database";
import { saveBoardTask } from "./board-actions";
import { boardStatuses, taskColumn, type BoardStatus } from "./board-model";
import { projectSession } from "./project-data";
import { ProjectLoadError } from "./project-error";
import { isProjectId, projectPriorities, type ProjectParams } from "./project-model";
import { WorkspaceForm, type FormField } from "./workspace-form";
import { option, workspacePage } from "./workspace-model";
import { ProjectPager, projectHref } from "./workspace-navigation";

const pageSize = 8;
const statuses = Object.keys(boardStatuses) as BoardStatus[];
const moveFields: FormField[] = [
  { name: "board_status", label: "Move to", required: true, options: boardStatuses },
  { name: "position", label: "Display position", type: "number" },
];

export async function ProjectBoard({ project, query }: { project: Row<"projects">; query: ProjectParams }) {
  const session = await projectSession();
  if (!session) return <ProjectLoadError />;
  const page = workspacePage(query.page);
  const priority = typeof query.priority === "string" ? option(projectPriorities, query.priority) : null;
  const milestone = typeof query.filter_milestone === "string" && isProjectId(query.filter_milestone) ? query.filter_milestone : null;
  const editId = typeof query.task === "string" && isProjectId(query.task) ? query.task : null;
  const createIn = typeof query.new === "string" ? option(boardStatuses, query.new) : null;
  const tasks = session.client.from("tasks");
  const [columns, milestones, editing, taskOptions] = await Promise.all([
    Promise.all(statuses.map(async (status) => {
      let request = tasks.select("id,title,due_date,priority,board_status,position,milestone_id,parent_task_id,depends_on_task_id,blocker,updated_at")
        .eq("user_id", session.owner).eq("project_id", project.id);
      if (status === "backlog" || status === "done") {
        request = request.or(`board_status.eq.${status},and(board_status.is.null,status.eq.${status === "done" ? "completed" : "open"})`);
      } else request = request.eq("board_status", status);
      if (priority) request = request.eq("priority", priority);
      if (milestone) request = request.eq("milestone_id", milestone);
      const start = (page - 1) * pageSize;
      return request.order("position").order("id").range(start, start + pageSize);
    })),
    session.client.from("project_milestones").select("id,title,archived_at").eq("user_id", session.owner).eq("project_id", project.id)
      .order("position").order("id").limit(120),
    editId ? tasks.select("*").eq("user_id", session.owner).eq("project_id", project.id).eq("id", editId).maybeSingle() : null,
    editId || createIn ? session.client.from("tasks").select("id,title").eq("user_id", session.owner).eq("project_id", project.id)
      .order("title").order("id").limit(120) : null,
  ]);
  if (columns.some((column) => column.error) || milestones.error || editing?.error || taskOptions?.error) {
    return <ProjectLoadError title="Could not load the board." />;
  }
  const params: Record<string, string> = { ...(priority && { priority }), ...(milestone && { filter_milestone: milestone }) };
  const href = (change: Record<string, string> = {}) => projectHref(project.id, "kanban", { ...params, ...change });
  const row = editing?.data;
  const milestoneRows = milestones.data ?? [];
  const milestoneLabels = Object.fromEntries(milestoneRows.map((item) => [item.id, item.title + (item.archived_at ? " (archived)" : "")]));
  const taskLabels = Object.fromEntries((taskOptions?.data ?? []).filter((item) => item.id !== row?.id).map((item) => [item.id, item.title]));
  for (const id of [row?.parent_task_id, row?.depends_on_task_id]) if (id && !taskLabels[id]) taskLabels[id] = "Current linked task";
  if (row?.milestone_id && !milestoneLabels[row.milestone_id]) milestoneLabels[row.milestone_id] = "Current linked milestone";
  const fields: FormField[] = [
    { name: "title", label: "Task title", required: true, max: 180 },
    { name: "board_status", label: "Column", required: true, options: boardStatuses },
    { name: "priority", label: "Priority", options: projectPriorities, required: true },
    { name: "due_date", label: "Due date", type: "date" },
    moveFields[1],
    { name: "milestone_id", label: "Milestone", options: milestoneLabels },
    { name: "parent_task_id", label: "Parent task", options: taskLabels },
    { name: "depends_on_task_id", label: "Predecessor", options: taskLabels },
    { name: "description", label: "Description", type: "textarea", max: 16000 },
    { name: "blocker", label: "Blocker", type: "textarea", max: 2000 },
  ];
  return <>
    <PageIntro title={`Kanban · ${project.title}`} />
    {query.notice === "task-saved" && <p role="status">Task saved.</p>}
    <Form action={`/projects/${project.id}`} className="ws-form">
      <input type="hidden" name="section" value="kanban" />
      <div className="ws-form-grid">
        <div className="ws-field"><FormLabel htmlFor="board-priority">Priority</FormLabel>
          <Select id="board-priority" name="priority" defaultValue={priority ?? ""}><option value="">All priorities</option>
            {Object.keys(projectPriorities).map((value) => <option key={value}>{value}</option>)}</Select></div>
        <div className="ws-field"><FormLabel htmlFor="board-milestone">Milestone</FormLabel>
          <Select id="board-milestone" name="filter_milestone" defaultValue={milestone ?? ""}><option value="">All milestones</option>
            {Object.entries(milestoneLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Select></div>
      </div>
      <Button type="submit" variant="outline">Filter board</Button>
    </Form>
    {(row || createIn) && !project.archived_at && <WorkspaceForm key={row?.id ?? createIn}
      heading={row ? "Edit project task" : "New project task"} submit="Save task"
      fields={fields} action={saveBoardTask.bind(null, project.id, row?.id ?? randomUUID(), row?.updated_at ?? null, false)}
      initial={row ? { ...row, board_status: taskColumn(row.board_status, row.status) } : { priority: "Normal", board_status: createIn, milestone_id: milestone }} />}
    {editId && !row && <p role="status">Task unavailable.</p>}
    <div className="hn-project-board">
      {statuses.map((status, index) => <section key={status} className="ws-list-pane" aria-label={boardStatuses[status]}>
        <div className="ws-pane-head"><h2>{boardStatuses[status]}</h2>
          {!project.archived_at && <Link className="hn-button" data-variant="ghost" href={href({ new: status })}>Add task</Link>}</div>
        {(columns[index].data ?? []).length === 0 && <p className="ws-inline-hint">No tasks in this column.</p>}
        <ul className="ws-rows">{columns[index].data?.slice(0, pageSize).map((item) => <li key={item.id} className="hn-board-task">
          <Link href={href({ task: item.id })}><strong>{item.title}</strong></Link>
          <p className="ws-inline-hint">{[item.priority, item.due_date && `Due ${item.due_date}`,
            item.parent_task_id && "Subtask", item.depends_on_task_id && "Has predecessor",
            item.milestone_id && milestoneLabels[item.milestone_id], item.blocker && `Blocker: ${item.blocker}`,
          ].filter(Boolean).join(" · ")}</p>
          {!project.archived_at && <details><summary>Move or reorder</summary><WorkspaceForm key={item.updated_at}
            fields={moveFields} heading={`Move ${item.title}`} submit="Apply move"
            initial={{ board_status: status, position: item.position }}
            action={saveBoardTask.bind(null, project.id, item.id, item.updated_at, true)} /></details>}
        </li>)}</ul>
      </section>)}
    </div>
    <ProjectPager project={project.id} section="kanban" page={page} more={columns.some((column) => (column.data?.length ?? 0) > pageSize)} params={params} />
  </>;
}
