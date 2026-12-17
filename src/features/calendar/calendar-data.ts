import "server-only";
import { cache } from "react";
import { isWorkspaceOwner } from "@/lib/supabase/config";
import { serverSupabase } from "@/lib/supabase/server";
import { result } from "@/lib/supabase/workspace-data";
import { addCalendarDays, agendaDays, agendaLimit, calendarDate, calendarToday, calendarZone } from "./calendar-model";
import { loadShifts } from "./shift-data";
import { loadSharedDates } from "@/features/integration/integration-data";

export const calendarSession = cache(async (writable = false) => {
  const client = await serverSupabase(writable);
  const { data: { user } } = await client.auth.getUser();
  return user && isWorkspaceOwner(user) ? { client, owner: user.id } : null;
});

type Session = NonNullable<Awaited<ReturnType<typeof calendarSession>>>;

export async function calendarTimeZone({ client, owner }: Session) {
  const settings = await client.from("user_settings").select("time_zone").eq("user_id", owner).maybeSingle();
  if (settings.error) throw new Error("Calendar time zone is unavailable.");
  return calendarZone(settings.data?.time_zone);
}

export async function loadCalendar(session: Session, requested: unknown) {
  const { client, owner } = session;
  const zone = await calendarTimeZone(session);
  const today = calendarToday(new Date(), zone);
  const start = calendarDate(requested) ?? today;
  const end = addCalendarDays(start, agendaDays - 1) ?? "9999-12-31";
  const [tasks, entries, reminders, shifts, shared] = await Promise.all([
    client.from("tasks").select("id,title,status,due_date").eq("user_id", owner)
      .gte("due_date", start).lte("due_date", end).order("due_date").order("id").limit(agendaLimit + 1),
    client.from("calendar_entries").select("id,title,event_date,updated_at").eq("user_id", owner)
      .gte("event_date", start).lte("event_date", end).order("event_date").order("id").limit(agendaLimit + 1),
    client.rpc("pending_calendar_task_reminders", { p_through: today }),
    loadShifts(session, start, end).catch(() => null),
    loadSharedDates(session,start,end,zone).catch(()=>null),
  ]);
  const taskRows = result(tasks);
  const entryRows = result(entries);
  const reminderRows = result(reminders);
  const shownTasks = taskRows.slice(0, agendaLimit);
  const subscriptions = shownTasks.length
    ? result(await client.from("calendar_task_reminders").select("task_id").eq("user_id", owner).eq("enabled", true)
      .in("task_id", shownTasks.map(({ id }) => id)))
    : [];
  return {
    start, end, today, zone, tasks: shownTasks, entries: entryRows.slice(0, agendaLimit), shifts: shifts?.slice(0, agendaLimit) ?? null,
    sharedDates:shared?.items??null, sharedLimited:shared?.limited??false,
    reminders: reminderRows.slice(0, agendaLimit), enabledTaskIds: new Set(subscriptions.map(({ task_id }) => task_id)),
    agendaLimited: taskRows.length > agendaLimit || entryRows.length > agendaLimit || (shifts?.length ?? 0) > agendaLimit,
    remindersLimited: reminderRows.length > agendaLimit,
  };
}

export type CalendarData = Awaited<ReturnType<typeof loadCalendar>>;
