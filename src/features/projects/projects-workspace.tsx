"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { CheckSquare, FileText, Folder, Pencil, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/feedback";
import { Checkbox, FormLabel, Select, Textarea, TextInput } from "@/components/ui/fields";
import { setQuery } from "@/components/workspace/client-utils";
import { projectStatuses, useWorkspace, type Project } from "@/components/workspace/session";
import { PageIntro, WorkspaceEmpty } from "@/components/workspace/shared";

export function ProjectsWorkspace() {
  const params = useSearchParams();
  const router = useRouter();
  const { projects, notes, tasks, createProject, createNote, updateProject, toggleTask, busy } = useWorkspace();
  const [status, setStatus] = useState("");
  const [editingId, setEditingId] = useState("");
  const selected = projects.find((project) => project.id === params.get("id"));
  const adding = params.has("new");
  const editing = !adding && selected?.id === editingId ? selected : undefined;
  const shown = projects.filter((project) => !status || project.status === status);
  const linkedNotes = selected ? notes.filter((note) => note.projectId === selected.id) : [];
  const tasksByProject = new Map<string, typeof tasks>();
  for (const task of tasks) {
    if (!task.projectId) continue;
    const group = tasksByProject.get(task.projectId);
    if (group) group.push(task);
    else tasksByProject.set(task.projectId, [task]);
  }
  const linkedTasks = selected ? tasksByProject.get(selected.id) ?? [] : [];
  const completedTasks = linkedTasks.filter((task) => task.completed).length;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const title = String(data.get("title") ?? "").trim();
    if (!title) return;
    const values = { title, description: String(data.get("description") ?? "").trim(), status: data.get("status") as Project["status"] };
    if (editing) {
      if (await updateProject(editing.id, values)) setEditingId("");
      return;
    }
    const id = await createProject(values);
    if (!id) return;
    setStatus("");
    setQuery({ new: null, id });
  }

  return (
    <div className="ws-page">
      <PageIntro title="Projects" description="Give related notes and tasks a place to come together." />
      {(adding || editing) && (
        <form key={editing?.id ?? "new"} className="ws-form" onSubmit={submit} aria-label={editing ? "Edit project" : "New project"}>
          <h2>{editing ? "Edit project" : "New project"}</h2>
          <div className="ws-form-grid">
            <div className="ws-field ws-field-wide"><FormLabel htmlFor="project-title">Project name</FormLabel><TextInput id="project-title" name="title" defaultValue={editing?.title} required pattern={".*\\S.*"} title="Enter a project name with at least one visible character." maxLength={120} placeholder="Name your project" /></div>
            <div className="ws-field"><FormLabel htmlFor="project-status">Status</FormLabel><Select id="project-status" name="status" defaultValue={editing?.status}>{projectStatuses.map((item) => <option key={item}>{item}</option>)}</Select></div>
            <div className="ws-field ws-field-full"><FormLabel htmlFor="project-description">Description</FormLabel><Textarea id="project-description" name="description" defaultValue={editing?.description} rows={3} placeholder="What is this project about?" /></div>
          </div>
          <div className="ws-inline-actions"><Button type="submit" loading={busy.includes(editing?.id ?? "create-project")}>{editing ? "Save project" : "Create project"}</Button><Button variant="ghost" onClick={() => { setEditingId(""); setQuery({ new: null }); }}>Cancel</Button></div>
        </form>
      )}
      <div className="ws-split ws-projects-split">
        <section className="ws-list-pane" aria-labelledby="project-list-title">
          <div className="ws-pane-head"><h2 id="project-list-title">Your projects</h2></div>
          <Select aria-label="Filter projects by status" value={status} onChange={(event) => setStatus(event.target.value)}><option value="">All statuses</option>{projectStatuses.map((item) => <option key={item}>{item}</option>)}</Select>
          {shown.length ? <ul className="ws-rows ws-project-index">{shown.map((project) => {
            const projectTasks = tasksByProject.get(project.id) ?? [];
            const completed = projectTasks.filter((task) => task.completed).length;
            return <li key={project.id}>
              <button type="button" aria-current={selected?.id === project.id ? "true" : undefined} onClick={() => setQuery({ id: project.id })}>
                <Folder size={17} aria-hidden="true" />
                <span className="ws-project-index-text">
                  <strong>{project.title}</strong>
                  {project.description && <span className="ws-project-description-preview">{project.description}</span>}
                  <small>{project.status}{projectTasks.length > 0 && ` · ${completed}/${projectTasks.length} tasks complete`}</small>
                </span>
              </button>
            </li>;
          })}</ul> : <WorkspaceEmpty icon={Folder} title={projects.length ? "No projects in this view" : "No projects yet"}>{projects.length ? "Select another status to see more projects." : "Create a project to group your work."}</WorkspaceEmpty>}
        </section>
        <section className="ws-detail-pane" aria-label="Project details">
          {selected ? (
            <div className="ws-project-detail">
              <div className="ws-pane-head"><h2>{selected.title}</h2><Badge tone={selected.status === "Completed" ? "success" : "neutral"}>{selected.status}</Badge></div>
              {selected.description && <p className="ws-project-description">{selected.description}</p>}
              {linkedTasks.length > 0 && <div className="ws-project-progress">
                <label htmlFor="project-progress">{completedTasks} of {linkedTasks.length} tasks complete</label>
                <progress id="project-progress" value={completedTasks} max={linkedTasks.length} />
              </div>}
              <div className="ws-inline-actions">
                <Select aria-label="Change project status" disabled={Boolean(editing) || busy.includes(selected.id)} value={selected.status} onChange={(event) => updateProject(selected.id, { status: event.target.value as Project["status"] })}>{projectStatuses.map((item) => <option key={item}>{item}</option>)}</Select>
                <Button variant="ghost" disabled={Boolean(editing) || busy.includes(selected.id)} onClick={() => { setQuery({ new: null }); setEditingId(selected.id); }}><Pencil aria-hidden="true" /> Edit project</Button>
              </div>
              <div className="ws-project-section">
                <div className="ws-section-heading"><h3>Notes</h3><Button variant="ghost" loading={busy.includes("create-note")} onClick={async () => {
                  const id = await createNote(selected.id);
                  if (id) router.push(`/notes?id=${id}`);
                }}><Plus aria-hidden="true" /> Add note</Button></div>
                {linkedNotes.length ? <ul className="ws-rows">{linkedNotes.map((note) => <li key={note.id}><Link href={`/notes?id=${note.id}`}><FileText size={16} aria-hidden="true" />{note.title || "Untitled note"}</Link></li>)}</ul> : <p className="ws-inline-hint">No notes linked to this project.</p>}
              </div>
              <div className="ws-project-section">
                <div className="ws-section-heading"><h3>Tasks</h3><Link className="hn-button" data-variant="ghost" href={`/tasks?new=1&project=${selected.id}`}><Plus aria-hidden="true" /> Add task</Link></div>
                {linkedTasks.length ? <ul className="ws-rows">{linkedTasks.map((task) => <li key={task.id}><label><Checkbox checked={task.completed} disabled={busy.includes(task.id)} onChange={() => toggleTask(task.id)} /><span>{task.title}</span></label></li>)}</ul> : <p className="ws-inline-hint"><CheckSquare size={15} aria-hidden="true" /> No tasks linked to this project.</p>}
              </div>
            </div>
          ) : (
            <div className="ws-pane-empty"><span className="ws-large-icon"><Folder size={28} aria-hidden="true" /></span><h2>Project details</h2><p>Choose a project to see its notes and tasks.</p>{!adding && <Button onClick={() => setQuery({ new: "1" })}><Plus aria-hidden="true" /> New project</Button>}</div>
          )}
        </section>
      </div>
    </div>
  );
}
