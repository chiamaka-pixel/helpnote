import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  CalendarDays, CheckSquare, Clock, Target,
} from "lucide-react";
import { Alert, Badge } from "@/components/ui/feedback";
import { PageIntro } from "@/components/workspace/shared";
import {
  calendarSession,
  calendarTimeZone,
  loadCalendar,
} from "@/features/calendar/calendar-data";
import {
  calendarDate,
  calendarToday,
  calendarLabel,
  addCalendarDays,
  calendarHref,
  shiftHref,
  shiftFormValue,
} from "@/features/calendar/calendar-model";
import {
  habitOutcome,
  type HabitOutcome,
} from "@/features/personal/habit-model";
import "@/features/planner/planner.css";

export const metadata = {
  title: "Daily planner | HelpNote",
};

type Props = {
  searchParams: Promise<{ date?: string }>;
};

const href = (day: string) =>
  "/planner?date=" + encodeURIComponent(day);

async function PlannerContent({ searchParams }: Props) {
  const session = await calendarSession();

  if (!session) redirect("/login");

  const { client, owner } = session;
  const zone = await calendarTimeZone(session);
  const today = calendarToday(new Date(), zone);
  const query = await searchParams;
  const day = calendarDate(query.date) ?? today;

  const previous = addCalendarDays(day, -1);
  const next = addCalendarDays(day, 1);

  const [calendar, tasks, habits, marks] = await Promise.all([
    loadCalendar(session, day).catch(() => null),

    client.from("tasks")
      .select("id,title,status,priority")
      .eq("user_id", owner)
      .eq("due_date", day)
      .order("title")
      .limit(101),

    client.from("personal_habits")
      .select("id,title,starts_on,weekdays")
      .eq("user_id", owner)
      .is("archived_at", null)
      .order("title")
      .limit(101),

    client.from("personal_habit_days")
      .select("habit_id,day,outcome")
      .eq("user_id", owner)
      .eq("day", day)
      .limit(101),
  ]);

  const events = calendar?.entries.filter(
    entry => entry.event_date === day,
  ) ?? [];

  const shifts = calendar?.shifts?.filter(
    shift => shift.starts_on <= day && shift.ends_on >= day,
  ) ?? [];

  const scheduledHabits = (habits.data ?? [])
    .slice(0, 100)
    .map(habit => {
      const history = new Map<string, HabitOutcome>();

      for (const mark of marks.data ?? []) {
        if (mark.habit_id === habit.id) {
          history.set(mark.day, mark.outcome);
        }
      }

      return {
        id: habit.id,
        title: habit.title,
        outcome: habitOutcome(
          day, today, habit.starts_on, habit.weekdays, history,
        ),
      };
    })
    .filter(habit => habit.outcome !== "Not scheduled");

  const orderedTasks = [...(tasks.data ?? [])].sort((a, b) => {
    const priority = { High: 0, Normal: 1, Low: 2 };

    return Number(a.status === "completed") -
      Number(b.status === "completed") ||
      priority[a.priority] - priority[b.priority];
  }).slice(0, 100);

  return <div className="ws-page hn-planner">
    <PageIntro
      title="Daily planner"
      description="Organize your commitments and focus on one day at a time."
    />

    <nav className="planner-navigation" aria-label="Planner date">
      {previous && <Link href={href(previous)}
        className="hn-button" data-variant="outline">
        Previous day
      </Link>}

      <Link href="/planner" className="hn-button"
        data-variant="outline">Today</Link>

      {next && <Link href={href(next)}
        className="hn-button" data-variant="outline">
        Next day
      </Link>}

      <form method="get" action="/planner"
        className="planner-navigation">
        <input type="date" name="date"
          aria-label="Planner date"
          defaultValue={day} key={day} required />
        <button type="submit" className="hn-button"
          data-variant="outline">Go</button>
      </form>
    </nav>

    <h2>{calendarLabel(day)}</h2>
    <p className="planner-muted">{zone}</p>

    <div className="planner-grid">
      <section className="ws-surface planner-panel">
        <div className="planner-heading">
          <CheckSquare size={20} />
          <h2>Daily priorities</h2>
        </div>

        {tasks.error
          ? <Alert tone="error" title="Tasks could not load." />
          : <>
            <p className="planner-muted">
              Open tasks appear first, ordered by priority.
            </p>
            <ul className="planner-list">
              {orderedTasks.map(task =>
                <li key={task.id}>
                  <Link href={"/tasks?id=" + task.id}>
                    {task.title}
                  </Link>
                  <Badge tone={task.status === "completed"
                    ? "success" : "neutral"}>
                    {task.status === "completed"
                      ? "Completed" : task.priority}
                  </Badge>
                </li>
              )}
            </ul>
            {!orderedTasks.length &&
              <p className="planner-muted">No tasks due.</p>}
            {(tasks.data?.length ?? 0) > 100 &&
              <p className="planner-muted">Showing first 100 tasks.</p>}
          </>}

        <div className="planner-footer">
          <Link href="/tasks" className="hn-button"
            data-variant="outline">Manage tasks</Link>
        </div>
      </section>

      <section className="ws-surface planner-panel">
        <div className="planner-heading">
          <CalendarDays size={20} />
          <h2>Appointments and events</h2>
        </div>

        {!calendar
          ? <Alert tone="error" title="Calendar could not load." />
          : <ul className="planner-list">
            {events.map(event =>
              <li key={event.id}>
                {event.title}<Badge>All day</Badge>
              </li>
            )}
            {!events.length &&
              <li>No calendar entries for this day.</li>}
          </ul>}

        <div className="planner-footer">
          <Link href={calendarHref(day) + "&new=1"}
            className="hn-button" data-variant="outline">
            Add calendar entry
          </Link>
        </div>
      </section>

      <section className="ws-surface planner-panel">
        <div className="planner-heading">
          <Clock size={20} />
          <h2>Work schedule</h2>
        </div>

        {!calendar || calendar.shifts === null
          ? <Alert tone="error" title="Work schedules could not load." />
          : <ul className="planner-list">
            {shifts.map(shift =>
              <li key={shift.id}>
                <div>
                  <strong>{shift.title}</strong>
                  <p className="planner-muted">
                    {shiftFormValue(shift.starts_at, shift.time_zone).date}
                    {" "}
                    {shiftFormValue(shift.starts_at, shift.time_zone).time}
                    {" to "}
                    {shiftFormValue(shift.ends_at, shift.time_zone).date}
                    {" "}
                    {shiftFormValue(shift.ends_at, shift.time_zone).time}
                  </p>
                </div>
              </li>
            )}
            {!shifts.length && <li>No scheduled shifts.</li>}
          </ul>}

        <div className="planner-footer">
          <Link href={shiftHref(day)}
            className="hn-button" data-variant="outline">
            Manage work schedules
          </Link>
        </div>
      </section>

      <section className="ws-surface planner-panel">
        <div className="planner-heading">
          <Target size={20} />
          <h2>Daily habits</h2>
        </div>

        {habits.error || marks.error
          ? <Alert tone="error" title="Habits could not load." />
          : <>
            <ul className="planner-list">
              {scheduledHabits.map(habit =>
                <li key={habit.id}>
                  {habit.title}
                  <Badge tone={habit.outcome === "Done"
                    ? "success" : "neutral"}>
                    {habit.outcome}
                  </Badge>
                </li>
              )}
              {!scheduledHabits.length &&
                <li>No active habits scheduled.</li>}
            </ul>
            {((habits.data?.length ?? 0) > 100 ||
              (marks.data?.length ?? 0) > 100) &&
              <p className="planner-muted">
                Habit results may be incomplete.
              </p>}
          </>}

        <div className="planner-footer">
          <Link href="/habits" className="hn-button"
            data-variant="outline">Track habits</Link>
        </div>
      </section>
    </div>

    {calendar?.agendaLimited &&
      <Alert tone="warning" title="Some calendar items may be hidden." />}

    <div className="planner-footer">
      <Link href="/review" className="hn-button"
        data-variant="outline">Open weekly review</Link>
      <Link href="/journal" className="hn-button"
        data-variant="outline">Open journal</Link>
    </div>
  </div>;
}

export default function PlannerPage(props: Props) {
  return <Suspense fallback={
    <div className="ws-page">Loading planner...</div>
  }>
    <PlannerContent {...props} />
  </Suspense>;
}