"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isProjectId } from "@/features/projects/project-model";
import type { WorkspaceActionState } from "@/features/projects/workspace-form";
import { text } from "@/features/projects/workspace-model";
import { calendarSession, calendarTimeZone } from "./calendar-data";
import { calendarDate, calendarHref, calendarToday, addCalendarDays, localShiftInstant } from "./calendar-model";

export async function saveCalendarEntry(id: string, version: string | null, _previous: WorkspaceActionState, form: FormData) {
  const session = await calendarSession(true);
  if (!session || !isProjectId(id)) return { error: "This calendar entry is unavailable." };
  let values: { title: string; event_date: string };
  try {
    const eventDate = calendarDate(text(form, "event_date", 10, true));
    if (!eventDate) return { error: "Enter a valid date." };
    values = { title: text(form, "title", 180, true), event_date: eventDate };
  } catch (error) {
    return { error: (error as Error).message };
  }
  const { client, owner } = session;
  const table = client.from("calendar_entries");
  const response = version === null
    ? await table.upsert({ ...values, id, user_id: owner }, { onConflict: "id", ignoreDuplicates: true })
    : await table.update(values).eq("id", id).eq("user_id", owner).eq("updated_at", version).select("id").maybeSingle();
  if (response.error) return { error: "Could not save this entry. Your edits are still available." };
  if (version !== null && !response.data) return { error: "This entry has changed. Reopen it before editing." };
  revalidatePath("/calendar");
  redirect(calendarHref(values.event_date) + "&notice=saved");
}

export async function removeCalendarEntry(id: string, version: string): Promise<WorkspaceActionState> {
  const session = await calendarSession(true);
  if (!session || !isProjectId(id)) return { error: "This calendar entry is unavailable." };
  const { data, error } = await session.client.from("calendar_entries").delete().eq("id", id)
    .eq("user_id", session.owner).eq("updated_at", version).select("id").maybeSingle();
  if (error || !data) return { error: "Could not remove the entry. Refresh the calendar and try again." };
  revalidatePath("/calendar");
  return {};
}

export async function setTaskReminder(id: string, expected: string, enabled: boolean): Promise<WorkspaceActionState> {
  const session = await calendarSession(true);
  if (!session || !isProjectId(id) || !calendarDate(expected)) return { error: "This reminder is unavailable." };
  const { client, owner } = session;
  const task = await client.from("tasks").select("id").eq("id", id).eq("user_id", owner)
    .eq("due_date", expected).eq("status", "open").maybeSingle();
  if (task.error || !task.data) return { error: "The task deadline has changed. Refresh the calendar and try again." };
  const { error } = await client.from("calendar_task_reminders").upsert({ user_id: owner, task_id: id, enabled });
  if (error) return { error: "Could not update the reminder. Try again." };
  revalidatePath("/calendar");
  return {};
}

export async function acknowledgeTaskReminder(id: string, expected: string): Promise<WorkspaceActionState> {
  const session = await calendarSession(true);
  if (!session || !isProjectId(id) || !calendarDate(expected)) return { error: "This reminder is unavailable." };
  const zone = await calendarTimeZone(session).catch(() => null);
  if (!zone || expected > calendarToday(new Date(), zone)) return { error: "This reminder is not due or is unavailable." };
  const { error } = await session.client.from("calendar_task_acknowledgments")
    .upsert({ user_id: session.owner, task_id: id, due_date: expected }, { ignoreDuplicates: true });
  if (error) return { error: "Could not acknowledge this reminder. Refresh the calendar and try again." };
  revalidatePath("/calendar");
  return {};
}

export async function snoozeTaskReminder(
  id: string,
  expected: string,
  duration: "15m" | "1h" | "tomorrow" | "clear",
): Promise<WorkspaceActionState> {
  const session = await calendarSession(true);

  if (!session || !isProjectId(id) || !calendarDate(expected)) {
    return { error: "This reminder is unavailable." };
  }

  if (!["15m", "1h", "tomorrow", "clear"].includes(duration)) {
    return { error: "Invalid snooze duration." };
  }

  const { client, owner } = session;

  const task = await client.from("tasks")
    .select("id")
    .eq("id", id)
    .eq("user_id", owner)
    .eq("due_date", expected)
    .eq("status", "open")
    .maybeSingle();

  if (task.error || !task.data) {
    return { error: "The task has changed. Refresh and try again." };
  }

  let until: string | null = null;

  try {
    const now = new Date();

    if (duration === "15m") {
      until = new Date(now.getTime() + 15 * 60000).toISOString();
    } else if (duration === "1h") {
      until = new Date(now.getTime() + 3600000).toISOString();
    } else if (duration === "tomorrow") {
      const zone = await calendarTimeZone(session);
      const tomorrow = addCalendarDays(calendarToday(now, zone), 1);

      if (!tomorrow) {
        return { error: "Could not calculate tomorrow's date." };
      }

      until = localShiftInstant(tomorrow, "08:00", zone);
    }
  } catch {
    return { error: "Could not calculate the reminder time." };
  }

  const { data, error } = await client
    .from("calendar_task_reminders")
    .update({
      snoozed_until: until,
      snoozed_due_date: until ? expected : null,
    })
    .eq("user_id", owner)
    .eq("task_id", id)
    .eq("enabled", true)
    .select("task_id")
    .maybeSingle();

  if (error || !data) {
    return { error: "Could not update the reminder." };
  }

  revalidatePath("/calendar");
  revalidatePath("/reminders");
  revalidatePath("/planner");
  revalidatePath("/");

  return {};
}
