"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, AudioLines, CheckSquare, FileText, Folder, ListPlus, Mic, PenLine } from "lucide-react";
import { Checkbox } from "@/components/ui/fields";
import { dateKey, useClock } from "@/components/workspace/client-utils";
import { useWorkspace } from "@/components/workspace/session";
import { SectionHeading, WorkspaceEmpty } from "@/components/workspace/shared";

export function Dashboard() {
  const router = useRouter();
  const { savedNotes, tasks, projects, recordings, createNote, toggleTask, busy, preferences } = useWorkspace();
  const now = useClock();
  const timeZone = preferences.timeZone || undefined;
  const hour = now ? Number(new Intl.DateTimeFormat("en", { hour: "numeric", hourCycle: "h23", timeZone }).format(now)) : undefined;
  const greeting = hour === undefined ? "Welcome to HelpNote" : hour < 12 ? "Good morning." : hour < 18 ? "Good afternoon." : "Good evening.";
  const today = tasks.filter((task) => now && task.date === dateKey(now, timeZone) && !task.completed);
  const activeProjects = projects.filter((project) => project.status === "Active");
  const readyRecordings = recordings.filter(({ status }) => status === "ready");
  const recentNotes = [...savedNotes].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 3);

  return (
    <div className="ws-page ws-dashboard">
      <div className="ws-dashboard-intro">
        {now ? <time className="ws-kicker" dateTime={dateKey(now, timeZone)}>{new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone }).format(now)}</time> : <span className="ws-kicker">Your workspace</span>}
        <h1>{greeting}</h1>
        <p>Make a note, plan the next step, or capture a thought out loud.</p>
      </div>

      <section className="ws-quick-area" aria-labelledby="capture-title">
        <h2 id="capture-title" className="ws-kicker">Quick capture</h2>
        <div className="ws-quick">
          <button className="ws-quick-action" type="button" disabled={busy.includes("create-note")} onClick={async () => {
            const id = await createNote();
            if (id) router.push(`/notes?id=${id}`);
          }}>
            <span className="ws-square ws-quick-primary"><PenLine size={19} aria-hidden="true" /></span>
            <span><strong>Write a note</strong><small>Open a blank draft</small></span><ArrowRight className="ws-quick-arrow" size={16} aria-hidden="true" />
          </button>
          <Link className="ws-quick-action" href="/tasks?new=1">
            <span className="ws-square"><ListPlus size={20} aria-hidden="true" /></span>
            <span><strong>Add a task</strong><small>Plan what comes next</small></span><ArrowRight className="ws-quick-arrow" size={16} aria-hidden="true" />
          </Link>
          <Link className="ws-quick-action" href="/voice-notes">
            <span className="ws-square"><Mic size={19} aria-hidden="true" /></span>
            <span><strong>Record audio</strong><small>Open the recorder</small></span><ArrowRight className="ws-quick-arrow" size={16} aria-hidden="true" />
          </Link>
        </div>
      </section>

      <div className="ws-overview">
        <section>
          <SectionHeading title="Recent notes" href="/notes" linkLabel="All notes" />
          {recentNotes.length ? <ul className="ws-rows">{recentNotes.map((note) => <li key={note.id}><Link href={`/notes?id=${note.id}`}><FileText size={17} aria-hidden="true" /><span>{note.title || "Untitled note"}</span></Link></li>)}</ul>
            : <WorkspaceEmpty icon={FileText} title="No notes yet">Start a note to keep a thought close.</WorkspaceEmpty>}
        </section>
        <section>
          <SectionHeading title="Today’s tasks" href="/tasks" linkLabel="All tasks" />
          {today.length ? <ul className="ws-rows">{today.slice(0, 4).map((task) => <li key={task.id}><label><Checkbox checked={task.completed} disabled={busy.includes(task.id)} onChange={() => toggleTask(task.id)} /><span>{task.title}</span></label></li>)}</ul>
            : <WorkspaceEmpty icon={CheckSquare} title="Nothing due today">Tasks due today will appear here.</WorkspaceEmpty>}
        </section>
        <section>
          <SectionHeading title="Active projects" href="/projects" linkLabel="All projects" />
          {activeProjects.length ? <ul className="ws-rows">{activeProjects.slice(0, 3).map((project) => <li key={project.id}><Link href={`/projects?id=${project.id}`}><Folder size={17} aria-hidden="true" /><span>{project.title}</span></Link></li>)}</ul>
            : <WorkspaceEmpty icon={Folder} title="No active projects">Bring related notes and tasks together.</WorkspaceEmpty>}
        </section>
        <section>
          <SectionHeading title="Recent voice notes" href="/voice-notes" linkLabel="All recordings" />
          {readyRecordings.length ? <ul className="ws-rows">{readyRecordings.slice(0, 3).map((recording) => <li key={recording.id}><Link href={`/voice-notes?id=${recording.id}`}><AudioLines size={17} aria-hidden="true" /><span>{recording.title}</span></Link></li>)}</ul>
            : <WorkspaceEmpty icon={AudioLines} title="No recordings yet">Record a voice note when typing can wait.</WorkspaceEmpty>}
        </section>
      </div>
    </div>
  );
}
