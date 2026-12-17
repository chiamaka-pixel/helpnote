import "server-only";

import { calendarSession, calendarTimeZone } from "./calendar-data";
import { loadSharedDates } from "@/features/integration/integration-data";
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

  const [tasks, events, shifts, shared] = await Promise.all([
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

    loadShifts(session, start, end).catch(() => null),
    calendarTimeZone(session).then(zone=>loadSharedDates(session,start,end,zone)).catch(()=>null)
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
    sharedDates:shared?.items??null,
    limited: Boolean(shared?.limited) || taskRows.length > monthLimit ||
      eventRows.length > monthLimit ||
      (shifts?.length ?? 0) > 100
  };
}

export type CalendarMonthData =
  Awaited<ReturnType<typeof loadCalendarMonth>>;