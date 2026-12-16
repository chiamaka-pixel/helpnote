"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, AudioLines, CalendarDays, CheckSquare, FileText, Folder, ListPlus, Mic, PenLine, ScanText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/fields";
import { dateKey, useClock } from "@/components/workspace/client-utils";
import { useWorkspace } from "@/components/workspace/session";
import { SectionHeading, WorkspaceEmpty } from "@/components/workspace/shared";

export function Dashboard({ projects }: { projects: { items: { id: string; title: string }[]; count: number } | null }) {
  const router = useRouter();
  const { email, savedNotes, tasks, recordings, createNote, toggleTask, busy, preferences } = useWorkspace();
  const now = useClock();
  const timeZone = preferences.timeZone || undefined;
  const hour = now ? Number(new Intl.DateTimeFormat("en", { hour: "numeric", hourCycle: "h23", timeZone }).format(now)) : undefined;
  const firstName = email.split("@")[0]?.match(/^[\p{L}][\p{L}\p{M}’'-]*/u)?.[0];
  const name = firstName && firstName[0].toLocaleUpperCase() + firstName.slice(1);
  const greeting = hour === undefined ? "Welcome" : hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const todayKey = now ? dateKey(now, timeZone) : "";
  const today = tasks.filter((task) => todayKey && task.date === todayKey && !task.completed);
  const deadlineTasks = tasks.filter(({ date, completed }) => todayKey && date && date !== todayKey && !completed)
    .sort((left, right) => left.date.localeCompare(right.date));
  const overdue = deadlineTasks.filter(({ date }) => date < todayKey);
  const upcoming = deadlineTasks.filter(({ date }) => date > todayKey).slice(0, 4);
  const readyRecordings = recordings.filter(({ status }) => status === "ready");
  const recentNotes = [...savedNotes].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 3);

  return (
    <div className="ws-page ws-dashboard">
      <section className="ws-welcome" aria-labelledby="welcome-title">
        <div className="ws-welcome-inner">
          {now && <time className="ws-welcome-date" dateTime={todayKey}><CalendarDays size={14} aria-hidden="true" />{new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone }).format(now)}</time>}
          <h1 id="welcome-title">{greeting}{name ? <span>, {name}.</span> : "."}</h1>
          <div className="ws-inline-actions ws-welcome-actions" role="group" aria-label="Quick capture">
          <Button loading={busy.includes("create-note")} onClick={async () => {
            const id = await createNote();
            if (id) router.push(`/notes?id=${id}`);
          }}><PenLine aria-hidden="true" /> Write a note</Button>
          <Link className="hn-button" data-variant="outline" href="/tasks?new=1"><ListPlus aria-hidden="true" /> Add a task</Link>
          <Link className="hn-button" data-variant="outline" href="/voice-notes"><Mic aria-hidden="true" /> Record audio</Link>
          <Link className="hn-button" data-variant="outline" href="/scanner"><ScanText aria-hidden="true" /> Scan document</Link>
          </div>
        </div>
      </section>

      <h2 className="ws-overview-title">Workspace overview</h2>
      <div className="ws-overview">
        <div className="ws-overview-column ws-overview-planning">
        <section>
          <SectionHeading title="Today’s tasks" href="/tasks" linkLabel="All tasks" count={today.length} />
          {today.length ? <ul className="ws-rows">{today.slice(0, 4).map((task) => <li key={task.id}><label><Checkbox checked={task.completed} disabled={busy.includes(task.id)} onChange={() => toggleTask(task.id)} /><span>{task.title}</span></label></li>)}</ul>
            : <WorkspaceEmpty icon={CheckSquare} title="Nothing due today">Tasks due today will appear here.</WorkspaceEmpty>}
        </section>
        <section>
          <SectionHeading title="Deadlines" href="/calendar" linkLabel="Calendar" />
          {overdue.length > 0 && <p className="ws-deadline-overdue">{overdue.length} overdue {overdue.length === 1 ? "task" : "tasks"}</p>}
          {overdue.length || upcoming.length ? <ul className="ws-rows">{[...overdue.slice(0, 3), ...upcoming].map((task) => (
            <li key={task.id}><Link href={`/tasks?id=${task.id}`}><CalendarDays size={17} aria-hidden="true" /><span>{task.title}</span><time className="ws-deadline-date" dateTime={task.date}>{task.date}</time></Link></li>
          ))}</ul> : <WorkspaceEmpty icon={CalendarDays} title="No upcoming deadlines">Add a due date to see it here.</WorkspaceEmpty>}
        </section>
        <section>
          <SectionHeading title="Active projects" href="/projects" linkLabel="All projects" count={projects?.count} />
          {projects === null ? <p className="ws-inline-hint">Could not load the project summary.</p>
            : projects.items.length ? <ul className="ws-rows">{projects.items.map((project) => <li key={project.id}><Link href={`/projects/${project.id}`}><Folder size={17} aria-hidden="true" /><span>{project.title}</span></Link></li>)}</ul>
            : <WorkspaceEmpty icon={Folder} title="No active projects">Bring related notes and tasks together.</WorkspaceEmpty>}
        </section>
        </div>
        <div className="ws-overview-column">
        <section className="ws-overview-notes">
          <SectionHeading title="Recent notes" href="/notes" linkLabel="All notes" count={savedNotes.length} />
          {recentNotes.length ? <ul className="ws-rows ws-overview-rows">{recentNotes.map((note) => <li key={note.id}><Link href={`/notes?id=${note.id}`}><span className="ws-square"><FileText size={17} aria-hidden="true" /></span><span className="ws-overview-item"><strong>{note.title || "Untitled note"}</strong><small>{note.text.trim() || note.category || "Blank draft"}</small></span><ArrowUpRight className="ws-quick-arrow" size={15} aria-hidden="true" /></Link></li>)}</ul>
            : <WorkspaceEmpty icon={FileText} title="No notes yet">Start a note to keep a thought close.</WorkspaceEmpty>}
        </section>
        <section className="ws-overview-voice">
          <SectionHeading title="Recent voice notes" href="/voice-notes" linkLabel="All recordings" count={readyRecordings.length} />
          {readyRecordings.length ? <ul className="ws-rows">{readyRecordings.slice(0, 3).map((recording) => <li key={recording.id}><Link href={`/voice-notes?id=${recording.id}`}><AudioLines size={17} aria-hidden="true" /><span>{recording.title}</span></Link></li>)}</ul>
            : <WorkspaceEmpty icon={AudioLines} title="No recordings yet">Record a voice note when typing can wait.</WorkspaceEmpty>}
        </section>
        </div>
      </div>
    </div>
  );
}
