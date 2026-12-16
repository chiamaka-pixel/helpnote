import "server-only";

import { calendarSession } from "./calendar-data";
import { loadShifts } from "./shift-data";
import { monthBounds } from "./month-model";

type Session = NonNullable<
  Awaited<ReturnType<typeof calendarSession>>
>;

const monthLimit = 500;

export async function loadCalendarMonth(
  session: Session,
  selected: string
) {
  const { client, owner } = session;
  const { start, end } = monthBounds(selected);

  const [tasks, events, shifts] = await Promise.all([
    client.from("tasks")
      .select("id,title,status,due_date")
      .eq("user_id", owner)
      .gte("due_date", start)
      .lte("due_date", end)
      .order("due_date")
      .order("id")
      .limit(monthLimit + 1),

    client.from("calendar_entries")
      .select("id,title,event_date")
      .eq("user_id", owner)
      .gte("event_date", start)
      .lte("event_date", end)
      .order("event_date")
      .order("id")
      .limit(monthLimit + 1),

    loadShifts(session, start, end).catch(() => null)
  ]);

  if (tasks.error || events.error) {
    throw new Error("Monthly calendar could not load.");
  }

  const taskRows = tasks.data ?? [];
  const eventRows = events.data ?? [];

  return {
    tasks: taskRows.slice(0, monthLimit),
    events: eventRows.slice(0, monthLimit),
    shifts: shifts?.slice(0, monthLimit) ?? null,
    limited: taskRows.length > monthLimit ||
      eventRows.length > monthLimit ||
      (shifts?.length ?? 0) > 100
  };
}

export type CalendarMonthData =
  Awaited<ReturnType<typeof loadCalendarMonth>>;