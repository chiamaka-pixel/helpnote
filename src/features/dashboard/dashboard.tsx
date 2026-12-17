"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight, AudioLines, CalendarDays,
  CheckSquare, Clock, FileText, Folder,
  ListPlus, Mic, PenLine, ScanText,
  Wallet, Inbox, Target, CircleCheck
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/fields";
import { dateKey, useClock } from "@/components/workspace/client-utils";
import { useWorkspace } from "@/components/workspace/session";
import type { PersonalDashboardData } from "./dashboard-data";
import { HabitDayForm } from "@/features/personal/habit-day-form";
import { useEffect } from "react";
import "./dashboard.css";

type Props = {
  projects: {
    items: { id: string; title: string }[];
    count: number;
  } | null;
  personal: PersonalDashboardData;
};

function PanelHeading({
  title, href, label = "View all"
}: {
  title: string;
  href: string;
  label?: string;
}) {
  return (
    <div className="pd-panel-heading">
      <h2>{title}</h2>
      <Link href={href}>
        {label}<ArrowUpRight size={13} />
      </Link>
    </div>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="pd-empty">{children}</p>;
}

export function Dashboard({ projects, personal }: Props) {
  const router = useRouter();

  const {
    email, savedNotes, tasks, recordings,
    createNote, toggleTask, busy, preferences
  } = useWorkspace();

  const now = useClock();
  const timeZone = preferences.timeZone || undefined;

  const hour = now
    ? Number(new Intl.DateTimeFormat("en", {
        hour: "numeric", hourCycle: "h23", timeZone
      }).format(now))
    : undefined;

  const firstName = email.split("@")[0]
    ?.match(/^[\p{L}][\p{L}\p{M}'-]*/u)?.[0];

  const name = firstName &&
    firstName[0].toLocaleUpperCase() + firstName.slice(1);

  const greeting = hour === undefined ? "Welcome"
    : hour < 12 ? "Good morning"
    : hour < 18 ? "Good afternoon" : "Good evening";

  const todayKey = now
    ? dateKey(now, timeZone)
    : personal?.today ?? "";

  const todayTasks = tasks.filter(
    (task) => todayKey && task.date === todayKey
  );

  const completedTasks = todayTasks.filter(
    (task) => task.completed
  ).length;

  const deadlines = tasks.filter(
    (task) => todayKey && task.date &&
      task.date !== todayKey && !task.completed
  ).sort((a, b) => a.date.localeCompare(b.date));

  const overdue = deadlines.filter(
    (task) => task.date < todayKey
  );

  const recentNotes = [...savedNotes]
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, 4);

  const readyRecordings = recordings.filter(
    (recording) => recording.status === "ready"
  );

  const current = personal?.today === todayKey
    ? personal : null;

  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    const timer = window.setInterval(refresh, 60000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [router]);

  const habits = current?.habits?.filter(
    (habit) => habit.outcome !== "Not scheduled"
  );
  const doneHabits = habits?.filter(
    (habit) => habit.outcome === "Done"
  ).length ?? 0;

  function formatShift(value: string) {
    return new Intl.DateTimeFormat(undefined, {
      month: "short", day: "numeric",
      hour: "numeric", minute: "2-digit", timeZone
    }).format(new Date(value));
  }

  return (
    <div className="ws-page pd-dashboard">
      <header className="pd-greeting">
        <div>
          <p className="pd-eyebrow">PERSONAL WORKSPACE</p>
          <h1>{greeting}{name ? `, ${name}.` : "."}</h1>
          <p>Your day, your plans, your space.</p>
        </div>
        {now && (
          <time className="pd-date" dateTime={todayKey}>
            <CalendarDays size={15} />
            {new Intl.DateTimeFormat(undefined, {
              weekday: "long", month: "long",
              day: "numeric", timeZone
            }).format(now)}
          </time>
        )}
      </header>

      <section className="pd-capture">
        <div className="pd-capture-top">
          <div>
            <p className="pd-eyebrow">QUICK CAPTURE</p>
            <h2>What&apos;s on your mind?</h2>
            <p>Keep a thought before it slips away.</p>
          </div>
          <Link href="/capture" className="pd-inbox-link">
            <Inbox size={17} /> Capture inbox
          </Link>
        </div>

        <div className="pd-capture-actions">
          <Button loading={busy.includes("create-note")}
            onClick={async () => {
              const id = await createNote();
              if (id) router.push(`/notes?id=${id}`);
            }}>
            <PenLine /> Write a note
          </Button>

          <Link className="hn-button" data-variant="outline"
            href="/tasks?new=1">
            <ListPlus /> Add task
          </Link>

          <Link className="hn-button" data-variant="outline"
            href="/voice-notes">
            <Mic /> Voice note
          </Link>

          <Link className="hn-button" data-variant="outline"
            href="/scanner">
            <ScanText /> Scan
          </Link>
        </div>
      </section>

      <div className="pd-grid">
        <section className="pd-panel pd-today">
          <PanelHeading title="Today's plan"
            href="/calendar" label="Calendar" />

          <div className="pd-progress-heading">
            <span>Tasks completed</span>
            <strong>{completedTasks}/{todayTasks.length}</strong>
          </div>

          <progress className="pd-progress"
            aria-label="Today's task completion"
            value={completedTasks}
            max={todayTasks.length || 1} />

          <ul className="pd-rows">
            {todayTasks.slice(0, 6).map((task) => (
              <li key={task.id}>
                <label className="pd-task">
                  <Checkbox checked={task.completed}
                    disabled={busy.includes(task.id)}
                    onChange={() => toggleTask(task.id)} />
                  <span className={task.completed ? "pd-done" : ""}>
                    {task.title}
                  </span>
                </label>
              </li>
            ))}
          </ul>

          {!todayTasks.length && (
            <Empty>No tasks scheduled for today.</Empty>
          )}

          <Link className="pd-add-link" href="/tasks?new=1">
            <ListPlus size={15} /> Add a task
          </Link>

          <div className="pd-subsection">
            <h3><CalendarDays size={16} /> Events</h3>
            {current?.events == null
              ? <Empty>Event summary unavailable.</Empty>
              : current.events.length
              ? <ul className="pd-rows">
                  {current.events.slice(0, 4).map((event) => (
                    <li key={event.id}>
                      <Link href={`/calendar?date=${event.event_date}`}>
                        {event.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              : <Empty>No events today.</Empty>}
          </div>

          <div className="pd-subsection">
            <h3><CalendarDays size={16} /> Linked commitments</h3>
            {current?.linkedDatesToday==null?<Empty>Linked dates unavailable.</Empty>:current.linkedDatesToday.length?
              <ul className="pd-rows">{current.linkedDatesToday.slice(0,4).map(item=><li key={item.key}><Link href={item.href} prefetch={false}>{item.title} · {item.label}</Link></li>)}</ul>:
              <Empty>No additional linked commitments today.</Empty>}
            <Link href="/calendar">Open shared calendar</Link>
          </div>
          <div className="pd-subsection">
            <h3><Clock size={16} /> Work schedule</h3>
            {current?.shifts == null
              ? <Empty>Work schedule unavailable.</Empty>
              : current.shifts.length
              ? <ul className="pd-rows">
                  {current.shifts.slice(0, 3).map((shift) => (
                    <li key={shift.id}>
                      <Link className="pd-record" href="/shifts">
                        <strong>{shift.title}</strong>
                        <small>
                          {formatShift(shift.starts_at)} -
                          {" "}{formatShift(shift.ends_at)}
                        </small>
                      </Link>
                    </li>
                  ))}
                </ul>
              : <Empty>No work shifts today.</Empty>}
          </div>
        </section>

        <section className="pd-panel pd-habits">
          <PanelHeading title="Daily habits" href="/habits" />

          {habits == null
            ? <Empty>Habit summary unavailable.</Empty>
            : habits.length
            ? <>
                <div className="pd-habit-summary">
                  <CircleCheck size={23} />
                  <div>
                    <strong>{doneHabits}</strong>
                    <small>Completed today</small>
                  </div>
                </div>
                <ul className="pd-rows">
                  {habits.slice(0, 5).map((habit) => (
                    <li key={habit.id}>
                      <div className="pd-habit-row">
                        <span>{habit.title}</span>
                        <span className="pd-outcome"
                          data-outcome={habit.outcome}>
                          {habit.outcome}
                        </span>
                      </div>
                      <div className="pd-habit-controls">
                        <HabitDayForm
                          id={habit.id}
                          day={todayKey}
                          label={habit.title}
                          selected={
                            habit.outcome === "Done" ? "done" :
                            habit.outcome === "Skipped" ? "skipped" :
                            undefined
                          }
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            : <Empty>No habits scheduled for today.</Empty>}

          <Link className="pd-add-link" href="/habits?new=1">
            <Target size={15} /> New habit
          </Link>
        </section>

        <section className="pd-panel pd-notes">
          <PanelHeading title="Recent notes" href="/notes" />

          {recentNotes.length
            ? <ul className="pd-rows">
                {recentNotes.map((note) => (
                  <li key={note.id}>
                    <Link className="pd-note-row"
                      href={`/notes?id=${note.id}`}>
                      <span className="pd-record-icon">
                        <FileText size={18} />
                      </span>
                      <span className="pd-record">
                        <strong>{note.title || "Untitled note"}</strong>
                        <small>{note.text.trim() ||
                          note.category || "Blank draft"}</small>
                      </span>
                      <ArrowUpRight size={14} />
                    </Link>
                  </li>
                ))}
              </ul>
            : <Empty>Your recent notes will appear here.</Empty>}
        </section>

        <section className="pd-panel pd-finance">
          <PanelHeading title="Monthly finances" href="/expenses" />

          {current?.finance == null
            ? <Empty>Financial summary unavailable.</Empty>
            : current.finance.length
            ? current.finance.map((entry) => (
                <div className="pd-money" key={entry.currency}>
                  <p>Total expenses</p>
                  <strong className="pd-money-value">
                    {entry.currency} {entry.expenses}
                  </strong>
                  <div className="pd-money-details">
                    <div>
                      <small>Income</small>
                      <strong>{entry.currency} {entry.income}</strong>
                    </div>
                    <div>
                      <small>Net balance</small>
                      <strong>{entry.currency} {entry.net}</strong>
                    </div>
                  </div>
                </div>
              ))
            : <Empty>No financial entries recorded this month.</Empty>}

          <Link className="pd-add-link" href="/expenses?new=1">
            <Wallet size={15} /> Record transaction
          </Link>
        </section>

        <section className="pd-panel">
          <PanelHeading title="Upcoming deadlines" href="/calendar" />
          {overdue.length > 0 && (
            <p className="pd-overdue">{overdue.length} overdue</p>
          )}
          {deadlines.length
            ? <ul className="pd-rows">
                {deadlines.slice(0, 5).map((task) => (
                  <li key={task.id}>
                    <Link className="pd-deadline"
                      href={`/tasks?id=${task.id}`}>
                      <span>{task.title}</span>
                      <time dateTime={task.date}>{task.date}</time>
                    </Link>
                  </li>
                ))}
              </ul>
            : <Empty>No upcoming deadlines.</Empty>}
        </section>

        <section className="pd-panel">
          <PanelHeading title="Voice notes" href="/voice-notes" />
          {readyRecordings.length
            ? <ul className="pd-rows">
                {readyRecordings.slice(0, 3).map((recording) => (
                  <li key={recording.id}>
                    <Link className="pd-simple-row"
                      href={`/voice-notes?id=${recording.id}`}>
                      <AudioLines size={18} />
                      <span>{recording.title}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            : <Empty>No voice recordings yet.</Empty>}
        </section>

        <section className="pd-panel pd-projects">
          <PanelHeading title="Active projects" href="/projects" />
          {projects === null
            ? <Empty>Project summary unavailable.</Empty>
            : projects.items.length
            ? <ul className="pd-rows">
                {projects.items.map((project) => (
                  <li key={project.id}>
                    <Link className="pd-simple-row"
                      href={`/projects/${project.id}`}>
                      <Folder size={17} />
                      <span>{project.title}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            : <Empty>No active projects.</Empty>}
        </section>
      </div>

      <footer className="pd-footer">
        <CheckSquare size={14} />
        <span>One thing at a time. Make today count.</span>
      </footer>
    </div>
  );
}