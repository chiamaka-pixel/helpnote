import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { CheckSquare, Plus } from "lucide-react";
import { Alert } from "@/components/ui/feedback";
import { PageIntro, WorkspaceEmpty, WorkspaceLoading } from "@/components/workspace/shared";
import { addCalendarDays, calendarDate, calendarLabel, calendarToday, calendarZone } from "@/features/calendar/calendar-model";
import { HabitDayForm } from "@/features/personal/habit-day-form";
import { habitHistoryDays, habitOutcome, habitSchedules, habitStreak, isHabitDay, type HabitOutcome } from "@/features/personal/habit-model";
import { archivePersonalItem, createHabit } from "@/features/personal/personal-actions";
import { projectSession } from "@/features/projects/project-data";
import { WorkspaceForm } from "@/features/projects/workspace-form";
import { workspacePage } from "@/features/projects/workspace-model";

export const metadata: Metadata = { title: "Habits · HelpNote" };

const fields = [
  { name: "title", label: "Habit", required: true, max: 180 },
  { name: "schedule", label: "Schedule", required: true, options: Object.fromEntries(Object.entries(habitSchedules).map(([key, value]) => [key, value.label])) },
  { name: "starts_on", label: "Start date", type: "date" as const },
];
const pageSize = 10;
const notices: Record<string, string> = { saved: "Habit saved.", archived: "Habit archived.", restored: "Habit restored." };

async function HabitsContent({ searchParams }: Pick<PageProps<"/habits">, "searchParams">) {
  const [params, session] = await Promise.all([searchParams, projectSession()]);
  if (!session) redirect("/login");
  const view = params.view === "archive" ? "archive" : "active";
  const root = view === "archive" ? "/habits?view=archive" : "/habits";
  const page = workspacePage(params.page);
  const startIndex = (page - 1) * pageSize;
  const habitsQuery = session.client.from("personal_habits").select("*").eq("user_id", session.owner);
  const [settings, result] = await Promise.all([
    session.client.from("user_settings").select("time_zone").eq("user_id", session.owner).maybeSingle(),
    (view === "archive" ? habitsQuery.not("archived_at", "is", null) : habitsQuery.is("archived_at", null))
      .order("title").order("id").range(startIndex, startIndex + pageSize),
  ]);
  const today = calendarToday(new Date(), calendarZone(settings.data?.time_zone));
  const oldest = addCalendarDays(today, 1 - habitHistoryDays) ?? today;
  const requestedDay = calendarDate(params.date);
  const ending = requestedDay && requestedDay >= oldest && requestedDay <= today ? requestedDay : today;
  const days = Array.from({ length: 7 }, (_, index) => addCalendarDays(ending, index - 6))
    .filter((day): day is string => day !== null && day >= oldest);
  const habits = result.data?.slice(0, pageSize) ?? [];
  const daysResult = habits.length ? await session.client.from("personal_habit_days").select("habit_id,day,outcome")
    .eq("user_id", session.owner).in("habit_id", habits.map(({ id }) => id)).gte("day", oldest).lte("day", today)
    .order("day", { ascending: false }).limit(pageSize * habitHistoryDays) : { data: [], error: null };
  const marksByHabit = new Map<string, Map<string, HabitOutcome>>();
  for (const mark of daysResult.data ?? []) {
    const marks = marksByHabit.get(mark.habit_id) ?? new Map<string, HabitOutcome>();
    marks.set(mark.day, mark.outcome);
    marksByHabit.set(mark.habit_id, marks);
  }
  const base = `${root}${root.includes("?") ? "&" : "?"}`;
  const earlier = addCalendarDays(ending, -7);
  const later = addCalendarDays(ending, 7);
  return <div className="ws-page">
    <PageIntro title="Habits" description="Track scheduled habits and review your recent streaks."
      aside={<Link className="hn-button" href="/habits?new=1"><Plus aria-hidden="true" />New habit</Link>} />
    <div className="ws-inline-actions">
      <Link className="hn-button" data-variant={view === "active" ? "secondary" : "ghost"} href="/habits">Active</Link>
      <Link className="hn-button" data-variant={view === "archive" ? "secondary" : "ghost"} href="/habits?view=archive">Archived</Link>
    </div>
    {typeof params.notice === "string" && notices[params.notice] && <p role="status">{notices[params.notice]}</p>}
    {result.error || daysResult.error ? <Alert tone="error" title="Could not load habits." announce="assertive" /> : <>
      {params.new === "1" && <WorkspaceForm action={createHabit.bind(null, crypto.randomUUID())} fields={fields} heading="New habit" submit="Save habit" />}
      {habits.length === 0 ? <WorkspaceEmpty icon={CheckSquare} title={view === "archive" ? "No archived habits" : "No habits yet"}>Active habits show their scheduled days here.</WorkspaceEmpty>
        : <>
          <div className="ws-section-heading">
            <h2>Week ending {calendarLabel(ending)}</h2>
            <div className="ws-inline-actions">
              {earlier && earlier >= oldest && <Link className="hn-button" data-variant="outline" href={`${base}date=${earlier}&page=${page}`}>Previous week</Link>}
              {ending < today && <Link className="hn-button" data-variant="outline" href={`${base}date=${later && later < today ? later : today}&page=${page}`}>Next week</Link>}
            </div>
          </div>
          <div className="ws-personal-records">{habits.map((habit) => {
            const marks = marksByHabit.get(habit.id) ?? new Map<string, HabitOutcome>();
            const streak = habitStreak(today, habit.starts_on, habit.weekdays, marks);
            return <section className="ws-surface ws-personal-record" key={habit.id}>
              <div className="ws-pane-head"><h2>{habit.title}</h2><span className="ws-session-label">{streak} in a row · last 90 days</span></div>
              <ul className="ws-habit-days">{days.map((day) => {
                const outcome = habitOutcome(day, today, habit.starts_on, habit.weekdays, marks);
                const label = calendarLabel(day);
                return <li key={day} data-outcome={outcome}>
                  <div className="ws-habit-day-heading"><time dateTime={day}>{label}</time><span>{outcome}</span></div>
                  {!habit.archived_at && isHabitDay(day, habit.starts_on, habit.weekdays) &&
                    <details><summary>Record day</summary><HabitDayForm id={habit.id} day={day} label={label} selected={marks.get(day)} /></details>}
                </li>;
              })}</ul>
              <WorkspaceForm action={archivePersonalItem.bind(null, "personal_habits", habit.id, habit.updated_at, !habit.archived_at)}
                fields={[]} heading="Habit archive" submit={habit.archived_at ? "Restore habit" : "Archive habit"} />
            </section>;
          })}</div>
          <nav aria-label="Habit pages" className="ws-inline-actions">
            {page > 1 && <Link className="hn-button" data-variant="outline" href={`${base}date=${ending}&page=${page - 1}`}>Previous page</Link>}
            {(result.data?.length ?? 0) > pageSize && <Link className="hn-button" data-variant="outline" href={`${base}date=${ending}&page=${page + 1}`}>Next page</Link>}
          </nav>
        </>}
    </>}
  </div>;
}

export default function HabitsPage(props: PageProps<"/habits">) {
  return <Suspense fallback={<WorkspaceLoading />}><HabitsContent searchParams={props.searchParams} /></Suspense>;
}
