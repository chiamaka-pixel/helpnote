import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarDays, Clock, Repeat } from "lucide-react";
import { Alert } from "@/components/ui/feedback";
import { PageIntro, WorkspaceEmpty } from "@/components/workspace/shared";
import {
  calendarSession,
  calendarTimeZone,
} from "@/features/calendar/calendar-data";
import { calendarToday } from "@/features/calendar/calendar-model";
import {
  RecurringTaskForm,
  RotationForm,
  GenerateOccurrencesForm,
  RecurrenceStatusForm,
  RecurrenceArchiveForm,
} from "@/features/recurrence/recurrence-forms";
import "@/features/recurrence/recurrence.css";

export const metadata = {
  title: "Recurring schedules | HelpNote",
};

async function RecurringContent() {
  const session = await calendarSession();

  if (!session) redirect("/login");

  const { client, owner } = session;

  const [zone, tasks, rotations] = await Promise.all([
    calendarTimeZone(session),
    client.from("task_recurrence_rules")
      .select("*").eq("user_id", owner)

      .order("created_at", { ascending: false }).limit(101),
    client.from("shift_rotation_rules")
      .select("*").eq("user_id", owner)

      .order("created_at", { ascending: false }).limit(101),
  ]);

  const today = calendarToday(new Date(), zone);

  if (tasks.error || rotations.error) {
    return <div className="ws-page">
      <PageIntro title="Recurring schedules" />
      <Alert tone="error" title="Could not load your recurring schedules.">
        <Link href="/recurring">Try again</Link>
      </Alert>
    </div>;
  }

  return <div className="ws-page recurrence-page">
    <PageIntro
      title="Recurring schedules"
      description="Build a routine around your work, personal tasks and commitments."
      aside={<Link href="/calendar" className="hn-button" data-variant="outline">
        <CalendarDays size={16} /> Open calendar
      </Link>}
    />

    <div className="recurrence-summary">
      <section className="ws-surface recurrence-stat">
        <Repeat size={20} />
        <span>Active task rules</span>
        <strong>{tasks.data.filter(rule => !rule.archived_at && !rule.paused_at).length}</strong>
      </section>

      <section className="ws-surface recurrence-stat">
        <Clock size={20} />
        <span>Active work rotations</span>
        <strong>{rotations.data.filter(rule => !rule.archived_at && !rule.paused_at).length}</strong>
      </section>
    </div>

    <section className="ws-surface recurrence-generate">
      <h2>Generate your schedule</h2>
      <GenerateOccurrencesForm />
    </section>

    <div className="recurrence-grid">
      <section className="ws-surface recurrence-panel">
        <RecurringTaskForm today={today} />
      </section>

      <section className="ws-surface recurrence-panel">
        <RotationForm today={today} zone={zone} />
      </section>

      <section className="ws-surface recurrence-panel">
        <h2>Recurring tasks</h2>

        {!tasks.data.length && <WorkspaceEmpty
          icon={Repeat} title="No recurring tasks">
          Create a repeating task to get started.
        </WorkspaceEmpty>}

        <ul className="recurrence-list">
          {tasks.data.slice(0, 100).map((rule) =>
            <li key={rule.id}>
              <strong>{rule.title}</strong>
              <span>
                Every {rule.repeat_interval} {
                  rule.frequency === "daily" ? "day" :
                  rule.frequency === "weekly" ? "week" : "month"
                }{rule.repeat_interval === 1 ? "" : "s"}
                {" | "}{rule.priority} priority
              </span>
              <small>
                Starts {rule.starts_on}
                {rule.ends_on ? ` | Ends ${rule.ends_on}` : ""}
              </small>
              <small>{rule.archived_at
                ? "Archived"
                : rule.paused_at ? "Paused" : "Active"}</small>

              {!rule.archived_at && <>
                <RecurrenceStatusForm
                  key={String(rule.paused_at)}
                  id={rule.id}
                  kind="task"
                  paused={Boolean(rule.paused_at)}
                />

                <details>
                  <summary>Edit schedule</summary>
                  <RecurringTaskForm today={today} rule={rule} />
                  <p className="recurrence-muted">
                    Changes affect newly generated occurrences.
                    Existing tasks and shifts remain unchanged.
                  </p>
                </details>
              </>}

              <RecurrenceArchiveForm
                key={rule.updated_at}
                id={rule.id}
                kind="task"
                version={rule.updated_at}
                archived={Boolean(rule.archived_at)}
              />
            </li>
          )}
        </ul>
      </section>

      <section className="ws-surface recurrence-panel">
        <h2>Work rotations</h2>

        {!rotations.data.length && <WorkspaceEmpty
          icon={Clock} title="No work rotations">
          Create a schedule using a preset or custom working hours.
        </WorkspaceEmpty>}

        <ul className="recurrence-list">
          {rotations.data.slice(0, 100).map((rule) =>
            <li key={rule.id}>
              <strong>{rule.title}</strong>
              <span>
                {rule.work_hours}h working / {rule.rest_hours}h resting
              </span>
              <small>
                {new Date(rule.starts_at).toLocaleString("en-GB", {
                  timeZone: rule.time_zone,
                })} | {rule.time_zone}
              </small>
              <small>{rule.archived_at
                ? "Archived"
                : rule.paused_at ? "Paused" : "Active"}</small>

              {!rule.archived_at && <>
                <RecurrenceStatusForm
                  key={String(rule.paused_at)}
                  id={rule.id}
                  kind="shift"
                  paused={Boolean(rule.paused_at)}
                />

                <details>
                  <summary>Edit schedule</summary>
                  <RotationForm today={today} zone={zone} rule={rule} />
                  <p className="recurrence-muted">
                    Changes affect newly generated occurrences.
                    Existing tasks and shifts remain unchanged.
                  </p>
                </details>
              </>}

              <RecurrenceArchiveForm
                key={rule.updated_at}
                id={rule.id}
                kind="shift"
                version={rule.updated_at}
                archived={Boolean(rule.archived_at)}
              />
            </li>
          )}
        </ul>
      </section>
    </div>
  </div>;
}

export default function RecurringPage() {
  return <Suspense fallback={<div className="ws-page">
    Loading recurring schedules...
  </div>}>
    <RecurringContent />
  </Suspense>;
}
