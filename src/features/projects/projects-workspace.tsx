"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { CheckSquare, FileText, Folder, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/feedback";
import { Checkbox, FormLabel, Select, Textarea, TextInput } from "@/components/ui/fields";
import { setQuery } from "@/components/workspace/client-utils";
import { projectStatuses, useWorkspace, type Project } from "@/components/workspace/session";
import { PageIntro, WorkspaceEmpty } from "@/components/workspace/shared";

export function ProjectsWorkspace() {
  const params = useSearchParams();
  const router = useRouter();
  const { projects, notes, tasks, createProject, createNote, updateProject, toggleTask } = useWorkspace();
  const [status, setStatus] = useState("");
  const selected = projects.find((project) => project.id === params.get("id"));
  const adding = params.has("new");
  const shown = projects.filter((project) => !status || project.status === status);
  const linkedNotes = selected ? notes.filter((note) => note.projectId === selected.id) : [];
  const linkedTasks = selected ? tasks.filter((task) => task.projectId === selected.id) : [];

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const title = String(data.get("title") ?? "").trim();
    if (!title) return;
    const id = createProject({ title, description: String(data.get("description") ?? "").trim(), status: data.get("status") as Project["status"] });
    setStatus("");
    setQuery({ new: null, id });
  }

  return (
    <div className="ws-page">
      <PageIntro title="Projects" description="Give related notes and tasks a place to come together." />
      {adding && (
        <form className="ws-form" onSubmit={submit} aria-label="New project">
          <h2>New project</h2>
          <div className="ws-form-grid">
            <div className="ws-field ws-field-wide"><FormLabel htmlFor="project-title">Project name</FormLabel><TextInput id="project-title" name="title" required pattern={".*\\S.*"} title="Enter a project name with at least one visible character." maxLength={120} placeholder="Name your project" /></div>
            <div className="ws-field"><FormLabel htmlFor="project-status">Status</FormLabel><Select id="project-status" name="status">{projectStatuses.map((item) => <option key={item}>{item}</option>)}</Select></div>
            <div className="ws-field ws-field-full"><FormLabel htmlFor="project-description">Description</FormLabel><Textarea id="project-description" name="description" rows={3} placeholder="What is this project about?" /></div>
          </div>
          <div className="ws-inline-actions"><Button type="submit">Create project</Button><Button variant="ghost" onClick={() => setQuery({ new: null })}>Cancel</Button></div>
        </form>
      )}
      <div className="ws-split">
        <section className="ws-list-pane" aria-labelledby="project-list-title">
          <div className="ws-pane-head"><h2 id="project-list-title">Your projects</h2></div>
          <Select aria-label="Filter projects by status" value={status} onChange={(event) => setStatus(event.target.value)}><option value="">All statuses</option>{projectStatuses.map((item) => <option key={item}>{item}</option>)}</Select>
          {shown.length ? <ul className="ws-rows ws-note-rows">{shown.map((project) => (
            <li key={project.id}><button type="button" aria-current={selected?.id === project.id ? "true" : undefined} onClick={() => setQuery({ id: project.id })}><Folder size={17} aria-hidden="true" /><span><strong>{project.title}</strong><small>{project.status}</small></span></button></li>
          ))}</ul> : <WorkspaceEmpty icon={Folder} title={projects.length ? "No projects in this view" : "No projects yet"}>{projects.length ? "Select another status to see more projects." : "Create a project to group your work."}</WorkspaceEmpty>}
        </section>
        <section className="ws-detail-pane" aria-label="Project details">
          {selected ? (
            <div className="ws-project-detail">
              <div className="ws-pane-head"><h2>{selected.title}</h2><Badge tone={selected.status === "Completed" ? "success" : "neutral"}>{selected.status}</Badge></div>
              {selected.description && <p className="ws-project-description">{selected.description}</p>}
              <Select aria-label="Change project status" value={selected.status} onChange={(event) => updateProject(selected.id, event.target.value as Project["status"])}>{projectStatuses.map((item) => <option key={item}>{item}</option>)}</Select>
              <div className="ws-project-section">
                <div className="ws-section-heading"><h3>Notes</h3><Button variant="ghost" onClick={() => router.push(`/notes?id=${createNote(selected.id)}`)}><Plus aria-hidden="true" /> Add note</Button></div>
                {linkedNotes.length ? <ul className="ws-rows">{linkedNotes.map((note) => <li key={note.id}><Link href={`/notes?id=${note.id}`}><FileText size={16} aria-hidden="true" />{note.title || "Untitled note"}</Link></li>)}</ul> : <p className="ws-inline-hint">No notes linked to this project.</p>}
              </div>
              <div className="ws-project-section">
                <div className="ws-section-heading"><h3>Tasks</h3><Link className="hn-button" data-variant="ghost" href={`/tasks?new=1&project=${selected.id}`}><Plus aria-hidden="true" /> Add task</Link></div>
                {linkedTasks.length ? <ul className="ws-rows">{linkedTasks.map((task) => <li key={task.id}><label><Checkbox checked={task.completed} onChange={() => toggleTask(task.id)} /><span>{task.title}</span></label></li>)}</ul> : <p className="ws-inline-hint"><CheckSquare size={15} aria-hidden="true" /> No tasks linked to this project.</p>}
              </div>
            </div>
          ) : (
            <div className="ws-pane-empty"><span className="ws-large-icon"><Folder size={28} aria-hidden="true" /></span><h2>Project details</h2><p>Choose a project to see its notes and tasks.</p>{!adding && <Button onClick={() => setQuery({ new: "1" })}><Plus aria-hidden="true" /> New project</Button>}</div>
          )}
        </section>
      </div>
      <p className="ws-footnote">Projects stay in this tab until you reload or close it.</p>
    </div>
  );
}
