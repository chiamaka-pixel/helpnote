import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Bell } from "lucide-react";
import { Alert, Badge } from "@/components/ui/feedback";
import { PageIntro, WorkspaceEmpty } from "@/components/workspace/shared";
import {
  calendarSession,
  calendarTimeZone,
} from "@/features/calendar/calendar-data";
import {
  calendarToday,
  calendarLabel,
} from "@/features/calendar/calendar-model";
import {
  snoozeTaskReminder,
  acknowledgeTaskReminder,
} from "@/features/calendar/calendar-actions";
import {
  CalendarControl,
  CalendarRefresh,
} from "@/features/calendar/calendar-controls";
import "@/features/planner/planner.css";
import { addCalendarDays } from "@/features/calendar/calendar-model";
import { loadSharedDates } from "@/features/integration/integration-data";
import { SharedDatesPanel } from "@/features/integration/shared-dates-panel";

export const metadata = {
  title: "Reminders | HelpNote",
};

const statuses = [
  "Overdue",
  "Due today",
  "Upcoming",
  "Snoozed",
  "Dismissed",
  "Completed",
] as const;

type ReminderStatus = typeof statuses[number];

async function ReminderContent() {
  const session = await calendarSession();

  if (!session) redirect("/login");

  const { client, owner } = session;
  const zone = await calendarTimeZone(session);
  const now = new Date();
  const today = calendarToday(now, zone);
  const shared = await loadSharedDates(session,today,addCalendarDays(today,30)??today,zone).catch(()=>null);
  const sharedPanel = <SharedDatesPanel items={shared?.items??null} limited={shared?.limited} description="Upcoming source dates for the next 30 days. They are not enabled reminders; open the source to manage it or create a task." />;


  const subscriptions = await client
    .from("calendar_task_reminders")
    .select("*")
    .eq("user_id", owner)
    .eq("enabled", true)
    .order("task_id")
    .limit(101);

  if (subscriptions.error) {
    return <div className="ws-page">
      <PageIntro title="Reminders" />
      <Alert tone="error" title="Reminders could not load." />
    </div>;
  }

  const ids = subscriptions.data.slice(0, 100)
    .map(item => item.task_id);

  if (!ids.length) {
    return <div className="ws-page hn-planner">
      <PageIntro title="Reminders"
        description="Stay on top of your commitments." />
      <WorkspaceEmpty icon={Bell} title="No enabled reminders">
        Enable a task reminder from your calendar.
      </WorkspaceEmpty>
      {sharedPanel}
      <Link href="/calendar" className="hn-button"
        data-variant="outline">Open calendar</Link>
    </div>;
  }

  const [tasks, acknowledgments] = await Promise.all([
    client.from("tasks")
      .select("id,title,status,due_date")
      .eq("user_id", owner)
      .in("id", ids)
      .limit(100),

    client.from("calendar_task_acknowledgments")
      .select("task_id,due_date")
      .eq("user_id", owner)
      .in("task_id", ids)
      .limit(1001),
  ]);

  if (tasks.error || acknowledgments.error) {
    return <div className="ws-page">
      <PageIntro title="Reminders" />
      <Alert tone="error" title="Reminder details could not load." />
    </div>;
  }

  const reminders = tasks.data.flatMap(task => {
    const subscription = subscriptions.data.find(
      item => item.task_id === task.id,
    );

    if (!subscription || !task.due_date) return [];

    const dismissed = acknowledgments.data.some(
      item => item.task_id === task.id &&
        item.due_date === task.due_date,
    );

    const snoozed =
      subscription.snoozed_due_date === task.due_date &&
      subscription.snoozed_until !== null &&
      Date.parse(subscription.snoozed_until) > now.getTime();

    const status: ReminderStatus =
      task.status === "completed" ? "Completed" :
      dismissed ? "Dismissed" :
      snoozed ? "Snoozed" :
      task.due_date < today ? "Overdue" :
      task.due_date === today ? "Due today" : "Upcoming";

    return [{
      ...task,
      due_date: task.due_date,
      status,
      snoozedUntil: subscription.snoozed_until,
    }];
  }).sort((a, b) => a.due_date.localeCompare(b.due_date));

  return <div className="ws-page hn-planner">
    <CalendarRefresh />

    <PageIntro
      title="Reminders"
      description="Manage upcoming deadlines and overdue commitments."
    />

    <p className="planner-muted">
      In-app reminders only. Tomorrow morning means 8:00 AM
      in your workspace time zone ({zone}).
    </p>

    {(subscriptions.data.length > 100 ||
      acknowledgments.data.length >= 1000) &&
      <Alert tone="warning"
        title="Reminder results may be incomplete." />}

    <div className="planner-grid">
      {statuses.map(status => {
        const items = reminders.filter(
          reminder => reminder.status === status,
        );

        return <section key={status}
          className="ws-surface planner-panel">

          <div className="planner-heading">
            <Bell size={18} />
            <h2>{status}</h2>
            <Badge>{items.length}</Badge>
          </div>

          {!items.length &&
            <p className="planner-muted">
              No {status.toLowerCase()} reminders.
            </p>}

          <ul className="planner-list">
            {items.map(item =>
              <li key={item.id}
                style={{ display: "grid" }}>

                <Link href={"/tasks?id=" + item.id}>
                  <strong>{item.title}</strong>
                </Link>

                <p className="planner-muted">
                  Due {calendarLabel(item.due_date)}
                </p>

                {status === "Snoozed" &&
                  item.snoozedUntil &&
                  <p className="planner-muted">
                    Snoozed until {
                      new Date(item.snoozedUntil)
                        .toLocaleString("en-GB", {
                          timeZone: zone,
                        })
                    }
                  </p>}

                {(status === "Overdue" ||
                  status === "Due today") &&
                  <div className="planner-footer">
                    <CalendarControl
                      action={snoozeTaskReminder.bind(
                        null, item.id, item.due_date, "15m",
                      )}
                      label={"Snooze " + item.title + " for 15 minutes"}>
                      15 min
                    </CalendarControl>

                    <CalendarControl
                      action={snoozeTaskReminder.bind(
                        null, item.id, item.due_date, "1h",
                      )}
                      label={"Snooze " + item.title + " for one hour"}>
                      1 hour
                    </CalendarControl>

                    <CalendarControl
                      action={snoozeTaskReminder.bind(
                        null, item.id, item.due_date, "tomorrow",
                      )}
                      label={"Snooze " + item.title + " until tomorrow"}>
                      Tomorrow
                    </CalendarControl>

                    <CalendarControl
                      action={acknowledgeTaskReminder.bind(
                        null, item.id, item.due_date,
                      )}
                      label={"Dismiss " + item.title}>
                      Dismiss
                    </CalendarControl>
                  </div>}

                {status === "Snoozed" &&
                  <CalendarControl
                    action={snoozeTaskReminder.bind(
                      null, item.id, item.due_date, "clear",
                    )}
                    label={"Cancel snooze for " + item.title}>
                    Cancel snooze
                  </CalendarControl>}
              </li>
            )}
          </ul>
        </section>;
      })}
    </div>

    {sharedPanel}
    <Link href="/calendar" className="hn-button"
      data-variant="outline">Manage calendar reminders</Link>
  </div>;
}

export default function RemindersPage() {
  return <Suspense fallback={
    <div className="ws-page">Loading reminders...</div>
  }>
    <ReminderContent />
  </Suspense>;
}