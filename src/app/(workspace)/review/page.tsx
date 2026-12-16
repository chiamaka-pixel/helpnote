import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  CheckSquare, Target, Banknote, CalendarDays, Clock,
} from "lucide-react";
import { Alert, Badge } from "@/components/ui/feedback";
import { PageIntro } from "@/components/workspace/shared";
import {
  calendarSession,
  calendarTimeZone,
} from "@/features/calendar/calendar-data";
import {
  calendarToday,
  calendarDate,
  calendarLabel,
  addCalendarDays,
  localShiftInstant,
} from "@/features/calendar/calendar-model";
import { decimalAmount } from "@/features/finance/finance-model";
import { weeklyWorkStatistics } from "@/features/planner/work-statistics";
import "@/features/planner/planner.css";

export const metadata = {
  title: "Weekly review | HelpNote",
};

type Props = {
  searchParams: Promise<{ date?: string }>;
};

async function ReviewContent({ searchParams }: Props) {
  const session = await calendarSession();

  if (!session) redirect("/login");

  const { client, owner } = session;
  const zone = await calendarTimeZone(session);
  const today = calendarToday(new Date(), zone);
  const query = await searchParams;
  const selected = calendarDate(query.date) ?? today;

  const weekday = new Date(selected + "T00:00:00Z").getUTCDay();

  const start = addCalendarDays(
    selected, -((weekday + 6) % 7),
  ) ?? selected;

  const end = addCalendarDays(start, 6) ?? start;
  const previous = addCalendarDays(start, -7);
  const next = addCalendarDays(start, 7);

  const work = await (async () => {
    try {
      const nextWeek = addCalendarDays(end, 1);

      if (!nextWeek) return null;

      const from = localShiftInstant(start, "00:00", zone);
      const through = localShiftInstant(nextWeek, "00:00", zone);

      const shifts = await client.from("work_shifts")
        .select("starts_at,ends_at")
        .eq("user_id", owner)
        .lt("starts_at", through)
        .gt("ends_at", from)
        .limit(501);

      if (shifts.error || shifts.data.length > 500) {
        return null;
      }

      return weeklyWorkStatistics(
        shifts.data, from, through,
      );
    } catch {
      return null;
    }
  })();

  const [tasks, marks, finance, goals] = await Promise.all([
    client.from("tasks")
      .select("id,title,status")
      .eq("user_id", owner)
      .gte("due_date", start)
      .lte("due_date", end)
      .limit(501),

    client.from("personal_habit_days")
      .select("habit_id,day,outcome")
      .eq("user_id", owner)
      .gte("day", start)
      .lte("day", end)
      .limit(501),

    client.rpc("finance_month_totals", {
      p_scope: "personal",
      p_from: start,
      p_through: end,
    }),

    client.from("personal_goals")
      .select("id,title,status,completed_on")
      .eq("user_id", owner)
      .is("archived_at", null)
      .gte("completed_on", start)
      .lte("completed_on", end)
      .eq("status", "completed")
      .limit(101),
  ]);

  const taskRows = tasks.data ?? [];
  const completed = taskRows.filter(
    task => task.status === "completed",
  ).length;

  const markRows = marks.data ?? [];
  const done = markRows.filter(
    mark => mark.outcome === "done",
  ).length;

  const skipped = markRows.filter(
    mark => mark.outcome === "skipped",
  ).length;

  return <div className="ws-page hn-planner">
    <PageIntro
      title="Weekly review"
      description="Review your commitments, recorded habits, finances and achievements."
    />

    <nav className="planner-navigation" aria-label="Review week">
      {previous && <Link href={"/review?date=" + previous}
        className="hn-button" data-variant="outline">
        Previous week
      </Link>}
      <Link href="/review" className="hn-button"
        data-variant="outline">This week</Link>
      {next && <Link href={"/review?date=" + next}
        className="hn-button" data-variant="outline">
        Next week
      </Link>}
    </nav>

    <h2>{calendarLabel(start)} - {calendarLabel(end)}</h2>
    <p className="planner-muted">
      Monday to Sunday. Results reflect currently saved records.
    </p>

    <div className="planner-grid">
      <section className="ws-surface planner-panel">
        <div className="planner-heading">
          <Clock size={20} />
          <h2>Scheduled working hours</h2>
        </div>

        {work === null
          ? <Alert tone="warning"
              title="Work schedule totals are unavailable." />
          : <>
              <strong className="planner-metric">
                {work.hours.toLocaleString("en-NG", {
                  maximumFractionDigits: 2,
                })} h
              </strong>

              <p>{work.count} scheduled shifts</p>

              <p>
                Average: {work.averageHours.toLocaleString(
                  "en-NG",
                  { maximumFractionDigits: 2 },
                )} hours per shift
              </p>

              <p className="planner-muted">
                Only scheduled hours within this week are counted.
                Overlapping shifts are counted separately.
                These are not actual attendance hours.
              </p>
            </>}

        <Link href="/shifts">Review work schedule</Link>
      </section>
      <section className="ws-surface planner-panel">
        <div className="planner-heading">
          <CheckSquare size={20} />
          <h2>Tasks due this week</h2>
        </div>

        {tasks.error || taskRows.length > 500
          ? <Alert tone="warning"
              title="Complete task totals are unavailable." />
          : <>
            <strong className="planner-metric">
              {completed} / {taskRows.length}
            </strong>
            <p className="planner-muted">
              Tasks due during this week that are currently completed.
              This is not a count of completion events.
            </p>
            <p>{taskRows.length - completed} currently open</p>
          </>}

        <Link href="/tasks">Review tasks</Link>
      </section>

      <section className="ws-surface planner-panel">
        <div className="planner-heading">
          <CalendarDays size={20} />
          <h2>Recorded habit outcomes</h2>
        </div>

        {marks.error || markRows.length > 500
          ? <Alert tone="warning"
              title="Complete habit totals are unavailable." />
          : <>
            <strong className="planner-metric">{done}</strong>
            <p>Completed habit occurrences</p>
            <p>{skipped} recorded skips</p>
            <p className="planner-muted">
              Unmarked days are not included in these totals.
            </p>
          </>}

        <Link href="/habits">Review habits</Link>
      </section>

      <section className="ws-surface planner-panel">
        <div className="planner-heading">
          <Banknote size={20} />
          <h2>Personal finances</h2>
        </div>

        {finance.error
          ? <Alert tone="error" title="Finance totals could not load." />
          : <>
            {!finance.data.length &&
              <p className="planner-muted">No recorded transactions.</p>}

            <ul className="planner-list">
              {finance.data.map(entry =>
                <li key={entry.currency}>
                  <div>
                    <strong>{entry.currency}</strong>
                    <p>Income: {decimalAmount(
                      entry.income_minor, entry.currency,
                    )}</p>
                    <p>Expenses: {decimalAmount(
                      entry.expense_minor, entry.currency,
                    )}</p>
                    <p>Net: {decimalAmount(
                      BigInt(entry.income_minor) -
                      BigInt(entry.expense_minor),
                      entry.currency,
                    )}</p>
                  </div>
                </li>
              )}
            </ul>
          </>}

        <Link href="/expenses">Review finances</Link>
      </section>

      <section className="ws-surface planner-panel">
        <div className="planner-heading">
          <Target size={20} />
          <h2>Goals achieved</h2>
        </div>

        {goals.error
          ? <Alert tone="error" title="Goals could not load." />
          : <>
            <strong className="planner-metric">
              {goals.data.length > 100
                ? "100+" : goals.data.length}
            </strong>
            <ul className="planner-list">
              {goals.data.slice(0, 100).map(goal =>
                <li key={goal.id}>
                  {goal.title}
                  <Badge tone="success">Completed</Badge>
                </li>
              )}
            </ul>
            {!goals.data.length &&
              <p className="planner-muted">
                No recorded goal completions this week.
              </p>}
          </>}

        <Link href="/goals">Review goals</Link>
      </section>
    </div>

    <div className="planner-footer">
      <Link href="/journal" className="hn-button"
        data-variant="outline">Write a reflection</Link>
      <Link href="/planner" className="hn-button"
        data-variant="outline">Plan your day</Link>
    </div>
  </div>;
}

export default function ReviewPage(props: Props) {
  return <Suspense fallback={
    <div className="ws-page">Loading weekly review...</div>
  }>
    <ReviewContent {...props} />
  </Suspense>;
}