"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FileText, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/fields";
import { useWorkspace } from "@/components/workspace/session";

export function ProjectRelationships({ id, archived }: { id: string; archived: boolean }) {
  const router = useRouter();
  const { notes, tasks, createNote, toggleTask, busy } = useWorkspace();
  const linkedNotes = notes.filter((note) => note.projectId === id);
  const linkedTasks = tasks.filter((task) => task.projectId === id);
  const completed = linkedTasks.filter((task) => task.completed).length;
  return <section className="ws-detail-pane ws-project-detail" aria-label="Linked work">
    <div className="ws-project-section">
      <div className="ws-section-heading"><h2>Notes</h2>{!archived && <Button variant="ghost" loading={busy.includes("create-note")} onClick={async () => {
        const note = await createNote(id);
        if (note) router.push(`/notes?id=${note}`);
      }}><Plus aria-hidden="true" /> Add note</Button>}</div>
      {linkedNotes.length ? <ul className="ws-rows">{linkedNotes.map((note) => <li key={note.id}>
        <Link href={`/notes?id=${note.id}`}><FileText size={16} aria-hidden="true" />{note.title || "Untitled note"}</Link>
      </li>)}</ul> : <p className="ws-inline-hint">No notes linked to this project.</p>}
    </div>
    <div className="ws-project-section">
      <div className="ws-section-heading"><h2>Tasks</h2>{!archived && <Link className="hn-button" data-variant="ghost" href={`/tasks?new=1&project=${id}`}><Plus aria-hidden="true" /> Add task</Link>}</div>
      {linkedTasks.length ? <>
        <p className="ws-inline-hint">{completed} of {linkedTasks.length} tasks complete</p>
        <ul className="ws-rows">{linkedTasks.map((task) => <li className="hn-project-task" key={task.id}>
          <Checkbox aria-label={`Complete ${task.title}`} checked={task.completed} disabled={busy.includes(task.id)} onChange={() => toggleTask(task.id)} />
          <Link href={`/tasks?id=${task.id}`}>{task.title}</Link>
        </li>)}</ul>
      </> : <p className="ws-inline-hint">No tasks linked to this project.</p>}
    </div>
  </section>;
}
