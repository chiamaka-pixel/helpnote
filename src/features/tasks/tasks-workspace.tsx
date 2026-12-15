"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { CalendarDays, CheckSquare, Pencil, Plus, Trash2 } from "lucide-react";
import { Button, IconButton } from "@/components/ui/button";
import { Checkbox, FormLabel, Select, Textarea, TextInput } from "@/components/ui/fields";
import { Dialog, DialogClose } from "@/components/ui/overlays";
import { dateKey, setQuery, useClock } from "@/components/workspace/client-utils";
import { priorities, useWorkspace, type Task } from "@/components/workspace/session";
import { PageIntro, WorkspaceEmpty } from "@/components/workspace/shared";
import { projectOptionLabel, type ProjectOption } from "@/features/projects/project-model";

const views = ["All tasks", "Today", "Upcoming", "Completed"] as const;

function dueLabel(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(new Date(year, month - 1, day));
}

export function TasksWorkspace({ projects }: { projects: ProjectOption[] }) {
  const params = useSearchParams();
  const { tasks, createTask, updateTask, toggleTask, removeTask, busy, preferences } = useWorkspace();
  const [view, setView] = useState<(typeof views)[number]>("All tasks");
  const [priority, setPriority] = useState("");
  const [editingId, setEditingId] = useState("");
  const highlightedId = params.get("id");
  const highlightedRow = useRef<HTMLLIElement>(null);
  const currentDate = useClock();
  const today = currentDate ? dateKey(currentDate, preferences.timeZone || undefined) : "";
  const adding = params.has("new");
  const projectId = params.get("project") ?? "";
  const editing = adding ? undefined : tasks.find(({ id }) => id === editingId);
  const shown = tasks.filter((task) => {
    if (task.id === highlightedId) return true;
    if (priority && task.priority !== priority) return false;
    if (view === "Completed") return task.completed;
    if (view === "Today") return Boolean(today) && !task.completed && task.date === today;
    if (view === "Upcoming") return Boolean(today) && !task.completed && Boolean(task.date) && task.date > today;
    return true;
  });

  useEffect(() => {
    if (highlightedId) highlightedRow.current?.focus();
  }, [highlightedId]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const title = String(data.get("title") ?? "").trim();
    if (!title) return;
    const values: Omit<Task, "id" | "completed"> = {
      title, description: String(data.get("description") ?? "").trim(),
      date: String(data.get("date") ?? ""), priority: data.get("priority") as Task["priority"],
      projectId: String(data.get("project") ?? ""),
    };
    if (editing) {
      if (await updateTask(editing.id, values)) setEditingId("");
      return;
    }
    if (!await createTask(values)) return;
    setView("All tasks");
    setPriority("");
    setQuery({ new: null, project: null, id: null });
  }

  return (
    <div className="ws-page ws-tasks-page">
      <PageIntro title="Tasks" description="Keep track of what needs doing and what’s already done." />
      {(adding || editing) && (
        <form key={editing?.id ?? "new"} className="ws-form" onSubmit={submit} aria-label={editing ? "Edit task" : "New task"}>
          <h2>{editing ? "Edit task" : "New task"}</h2>
          <div className="ws-form-grid">
            <div className="ws-field ws-field-wide"><FormLabel htmlFor="task-title">Task title</FormLabel><TextInput id="task-title" name="title" defaultValue={editing?.title} required pattern={".*\\S.*"} title="Enter a task title with at least one visible character." maxLength={180} placeholder="What needs doing?" /></div>
            <div className="ws-field"><FormLabel htmlFor="task-date">Due date</FormLabel><TextInput id="task-date" name="date" type="date" defaultValue={editing ? editing.date : view === "Today" ? today : undefined} /></div>
            <div className="ws-field"><FormLabel htmlFor="task-priority">Priority</FormLabel><Select id="task-priority" name="priority" defaultValue={editing?.priority ?? "Normal"}>{priorities.map((item) => <option key={item}>{item}</option>)}</Select></div>
            <div className="ws-field"><FormLabel htmlFor="task-project">Project</FormLabel><Select id="task-project" name="project" defaultValue={editing?.projectId ?? projectId}><option value="">No project</option>{projects.map((project) => <option value={project.id} key={project.id}>{projectOptionLabel(project)}</option>)}</Select></div>
            <div className="ws-field ws-field-full"><FormLabel htmlFor="task-description">Description</FormLabel><Textarea id="task-description" name="description" defaultValue={editing?.description} rows={3} /></div>
          </div>
          <div className="ws-inline-actions"><Button type="submit" loading={busy.includes(editing?.id ?? "create-task")}>{editing ? "Save task" : "Add task"}</Button><Button variant="ghost" onClick={() => { setEditingId(""); setQuery({ new: null, project: null }); }}>Cancel</Button></div>
        </form>
      )}
      <section aria-label="Task list" className="ws-surface">
        <div className="ws-filter-bar">
          <div className="ws-view-filters" role="group" aria-label="Task views">
            {views.map((item) => <button key={item} type="button" aria-pressed={item === view} onClick={() => { setQuery({ id: null }); setView(item); }}>{item}</button>)}
          </div>
          <Select aria-label="Filter by priority" value={priority} onChange={(event) => { setQuery({ id: null }); setPriority(event.target.value); }}><option value="">All priorities</option>{priorities.map((item) => <option key={item}>{item}</option>)}</Select>
        </div>
        {shown.length ? (
          <ul className="ws-task-list">{shown.map((task) => {
            const project = projects.find(({ id }) => id === task.projectId);
            return (
            <li key={task.id} data-highlighted={highlightedId === task.id || undefined}
              ref={highlightedId === task.id ? highlightedRow : undefined} tabIndex={highlightedId === task.id ? -1 : undefined}>
              <label className="ws-task-check"><Checkbox aria-label={task.title} checked={task.completed} disabled={busy.includes(task.id)} onChange={() => toggleTask(task.id)} />
                <span className="ws-task-text"><strong data-completed={task.completed || undefined}>{task.title}</strong>{task.description && <small>{task.description}</small>}</span>
              </label>
              <div className="ws-task-metadata">
                {task.date && <span className="ws-task-date"><CalendarDays size={14} aria-hidden="true" /><time dateTime={task.date}>{dueLabel(task.date)}</time></span>}
                {project && <Link className="ws-task-project" href={`/projects/${project.id}`}>{projectOptionLabel(project)}</Link>}
                <span className="ws-task-priority" data-priority={task.priority}>{task.priority}</span>
              </div>
              <div className="ws-inline-actions ws-task-actions">
                <IconButton aria-label={`Edit task: ${task.title}`} title="Edit task" disabled={busy.includes(task.id)} onClick={() => {
                  setQuery({ new: null, project: null }); setEditingId(task.id);
                }}><Pencil aria-hidden="true" /></IconButton>
                <Dialog trigger={<IconButton aria-label={`Delete task: ${task.title}`} title="Delete task" disabled={busy.includes(task.id)}><Trash2 aria-hidden="true" /></IconButton>}
                  title="Delete this task?" description="This permanently removes the task from your workspace."
                  footer={<><DialogClose asChild><Button variant="ghost">Cancel</Button></DialogClose><DialogClose asChild><Button variant="destructive" onClick={() => removeTask(task.id)}>Delete task</Button></DialogClose></>} />
              </div>
            </li>
          ); })}</ul>
        ) : (
          <div className="ws-pane-empty">
            <WorkspaceEmpty icon={CheckSquare} title={tasks.length ? "No tasks in this view" : "No tasks yet"}>{tasks.length ? "Change the view or priority to see other tasks." : "Add a task to give your next step a place to land."}</WorkspaceEmpty>
            {!adding && <Button variant="outline" onClick={() => setQuery({ new: "1" })}><Plus aria-hidden="true" /> Add a task</Button>}
          </div>
        )}
      </section>
    </div>
  );
}
