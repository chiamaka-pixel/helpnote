"use client";

import { useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { CalendarDays, CheckSquare, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/feedback";
import { Checkbox, FormLabel, Select, TextInput } from "@/components/ui/fields";
import { dateKey, setQuery, useClock } from "@/components/workspace/client-utils";
import { priorities, useWorkspace, type Task } from "@/components/workspace/session";
import { PageIntro, WorkspaceEmpty } from "@/components/workspace/shared";

const views = ["All tasks", "Today", "Upcoming", "Completed"] as const;

function dueLabel(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(new Date(year, month - 1, day));
}

export function TasksWorkspace() {
  const params = useSearchParams();
  const { tasks, projects, createTask, toggleTask } = useWorkspace();
  const [view, setView] = useState<(typeof views)[number]>("All tasks");
  const [priority, setPriority] = useState("");
  const currentDate = useClock();
  const today = currentDate ? dateKey(currentDate) : "";
  const adding = params.has("new");
  const projectId = params.get("project") ?? "";
  const shown = tasks.filter((task) => {
    if (priority && task.priority !== priority) return false;
    if (view === "Completed") return task.completed;
    if (view === "Today") return Boolean(today) && !task.completed && task.date === today;
    if (view === "Upcoming") return Boolean(today) && !task.completed && Boolean(task.date) && task.date > today;
    return true;
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const title = String(data.get("title") ?? "").trim();
    if (!title) return;
    createTask({
      title, date: String(data.get("date") ?? ""), priority: data.get("priority") as Task["priority"],
      projectId: String(data.get("project") ?? ""),
    });
    setView("All tasks");
    setPriority("");
    setQuery({ new: null, project: null, id: null });
  }

  return (
    <div className="ws-page">
      <PageIntro title="Tasks" description="Keep track of what needs doing and what’s already done." />
      {adding && (
        <form className="ws-form" onSubmit={submit} aria-label="New task">
          <h2>New task</h2>
          <div className="ws-form-grid">
            <div className="ws-field ws-field-wide"><FormLabel htmlFor="task-title">Task title</FormLabel><TextInput id="task-title" name="title" required pattern={".*\\S.*"} title="Enter a task title with at least one visible character." maxLength={180} placeholder="What needs doing?" /></div>
            <div className="ws-field"><FormLabel htmlFor="task-date">Due date</FormLabel><TextInput id="task-date" name="date" type="date" defaultValue={view === "Today" ? today : undefined} /></div>
            <div className="ws-field"><FormLabel htmlFor="task-priority">Priority</FormLabel><Select id="task-priority" name="priority" defaultValue="Normal">{priorities.map((item) => <option key={item}>{item}</option>)}</Select></div>
            <div className="ws-field"><FormLabel htmlFor="task-project">Project</FormLabel><Select id="task-project" name="project" defaultValue={projectId}><option value="">No project</option>{projects.map((project) => <option value={project.id} key={project.id}>{project.title}</option>)}</Select></div>
          </div>
          <div className="ws-inline-actions"><Button type="submit">Add task</Button><Button variant="ghost" onClick={() => setQuery({ new: null, project: null })}>Cancel</Button></div>
        </form>
      )}
      <section aria-label="Task list" className="ws-surface">
        <div className="ws-filter-bar">
          <div className="ws-view-filters" role="group" aria-label="Task views">
            {views.map((item) => <button key={item} type="button" aria-pressed={item === view} onClick={() => setView(item)}>{item}</button>)}
          </div>
          <Select aria-label="Filter by priority" value={priority} onChange={(event) => setPriority(event.target.value)}><option value="">All priorities</option>{priorities.map((item) => <option key={item}>{item}</option>)}</Select>
        </div>
        {shown.length ? (
          <ul className="ws-task-list">{shown.map((task) => (
            <li key={task.id} data-highlighted={params.get("id") === task.id || undefined}>
              <label className="ws-task-check"><Checkbox checked={task.completed} onChange={() => toggleTask(task.id)} /><span data-completed={task.completed || undefined}>{task.title}</span></label>
              {task.date && <span className="ws-task-date"><CalendarDays size={15} aria-hidden="true" /><time dateTime={task.date}>{dueLabel(task.date)}</time></span>}
              <Badge tone={task.priority === "High" ? "warning" : "neutral"}>{task.priority}</Badge>
            </li>
          ))}</ul>
        ) : (
          <div className="ws-pane-empty">
            <WorkspaceEmpty icon={CheckSquare} title={tasks.length ? "No tasks in this view" : "No tasks yet"}>{tasks.length ? "Change the view or priority to see other tasks." : "Add a task to give your next step a place to land."}</WorkspaceEmpty>
            {!adding && <Button variant="outline" onClick={() => setQuery({ new: "1" })}><Plus aria-hidden="true" /> Add a task</Button>}
          </div>
        )}
      </section>
      <p className="ws-footnote">Tasks stay in this tab until you reload or close it.</p>
    </div>
  );
}
