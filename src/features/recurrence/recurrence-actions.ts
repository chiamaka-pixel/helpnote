"use server";

import { revalidatePath } from "next/cache";
import { calendarSession, calendarTimeZone } from "@/features/calendar/calendar-data";
import {
  calendarDate,
  calendarToday,
  addCalendarDays,
  localShiftInstant,
  validateShiftZone,
} from "@/features/calendar/calendar-model";
import { recurringDates, rotationOccurrences } from "./recurrence-model";

export type RecurrenceState = {
  error?: string;
  message?: string;
};

function field(form: FormData, name: string) {
  return String(form.get(name) ?? "").trim();
}

function refreshSchedules() {
  for (const path of [
    "/",
    "/tasks",
    "/calendar",
    "/shifts",
    "/recurring",
    "/planner",
    "/review",
  ]) {
    revalidatePath(path);
  }
}

async function saveRecurringTask(
  editing: { id: string; version: string } | null,
  _previous: RecurrenceState,
  form: FormData,
): Promise<RecurrenceState> {
  const session = await calendarSession(true);
  if (!session) return { error: "Your session has expired." };

  const title = field(form, "title");
  const startsOn = field(form, "starts_on");
  const endsOn = field(form, "ends_on");
  const frequency = field(form, "frequency");
  const interval = Number(field(form, "interval"));
  const priority = field(form, "priority");

  if (!title || title.length > 180) {
    return { error: "Enter a valid task title." };
  }

  if (!calendarDate(startsOn) ||
      (endsOn && (!calendarDate(endsOn) || endsOn < startsOn))) {
    return { error: "Enter a valid date range." };
  }

  if (frequency !== "daily" &&
      frequency !== "weekly" &&
      frequency !== "monthly") {
    return { error: "Select a valid repeat frequency." };
  }

  if (!Number.isInteger(interval) || interval < 1 || interval > 365) {
    return { error: "Repeat interval must be between 1 and 365." };
  }

  if (priority !== "Low" &&
      priority !== "Normal" &&
      priority !== "High") {
    return { error: "Select a valid priority." };
  }

  const description = field(form, "description");
  if (description.length > 10000) {
    return { error: "Task description is too long." };
  }

  const values: {
    user_id: string;
    title: string;
    description: string;
    starts_on: string;
    ends_on: string | null;
    frequency: "daily" | "weekly" | "monthly";
    repeat_interval: number;
    priority: "Low" | "Normal" | "High";
  } = {
      user_id: session.owner,
      title,
      description,
      starts_on: startsOn,
      ends_on: endsOn || null,
      frequency,
      repeat_interval: interval,
      priority,
  };

  const table = session.client.from("task_recurrence_rules");

  const response = editing
    ? await table.update({
        ...values,
        updated_at: new Date().toISOString(),
      })
      .eq("id", editing.id)
      .eq("user_id", session.owner)
      .eq("updated_at", editing.version)
      .is("archived_at", null)
      .select("id").maybeSingle()
    : await table.insert(values).select("id").maybeSingle();

  if (response.error || !response.data) {
    return { error: "Could not save the rule. Refresh and try again." };
  }

  refreshSchedules();
  return { message: "Recurring task saved. Generate occurrences when ready." };
}

async function saveShiftRotation(
  editing: { id: string; version: string } | null,
  _previous: RecurrenceState,
  form: FormData,
): Promise<RecurrenceState> {
  const session = await calendarSession(true);
  if (!session) return { error: "Your session has expired." };

  const title = field(form, "title");
  const zone = validateShiftZone(field(form, "time_zone"));
  const workHours = Number(field(form, "work_hours"));
  const restHours = Number(field(form, "rest_hours"));

  if (!title || title.length > 180 || !zone) {
    return { error: "Enter a valid title and time zone." };
  }

  if (!Number.isInteger(workHours) ||
      workHours < 1 || workHours > 48 ||
      !Number.isInteger(restHours) ||
      restHours < 1 || restHours > 720) {
    return { error: "Enter valid work and rest durations." };
  }

  let startsAt: string;

  try {
    startsAt = localShiftInstant(
      field(form, "starts_on"),
      field(form, "start_time"),
      zone,
    );
  } catch {
    return { error: "Enter a valid starting date and time." };
  }

  const values = {
      user_id: session.owner,
      title,
      time_zone: zone,
      starts_at: startsAt,
      work_hours: workHours,
      rest_hours: restHours,
  };

  const table = session.client.from("shift_rotation_rules");

  const response = editing
    ? await table.update({
        ...values,
        updated_at: new Date().toISOString(),
      })
      .eq("id", editing.id)
      .eq("user_id", session.owner)
      .eq("updated_at", editing.version)
      .is("archived_at", null)
      .select("id").maybeSingle()
    : await table.insert(values).select("id").maybeSingle();

  if (response.error || !response.data) {
    return { error: "Could not save the rotation. Refresh and try again." };
  }

  refreshSchedules();
  return { message: "Work rotation saved. Generate occurrences when ready." };
}

export async function generateRecurringOccurrences(
  _previous: RecurrenceState,
  _form: FormData,
): Promise<RecurrenceState> {
  void _form;

  const session = await calendarSession(true);
  if (!session) return { error: "Your session has expired." };

  const { client, owner } = session;

  try {
    const zone = await calendarTimeZone(session);
    const today = calendarToday(new Date(), zone);
    const through = addCalendarDays(today, 29);

    if (!through) {
      return { error: "Could not calculate the scheduling period." };
    }

    const exceptionFrom = addCalendarDays(today, -2);
    const exceptionThrough = addCalendarDays(through, 2);
    const nextDay = addCalendarDays(through, 1);

    if (!exceptionFrom || !exceptionThrough || !nextDay) {
      return { error: "Could not calculate the scheduling boundaries." };
    }

    const [tasks, rotations, taskExceptions, shiftExceptions] =
      await Promise.all([
        client.from("task_recurrence_rules")
          .select("*").eq("user_id", owner)
          .is("archived_at", null).is("paused_at", null).limit(101),
        client.from("shift_rotation_rules")
          .select("*").eq("user_id", owner)
          .is("archived_at", null).is("paused_at", null).limit(101),
        client.from("task_recurrence_exceptions")
          .select("*").eq("user_id", owner)
          .gte("occurrence_on", today)
          .lte("occurrence_on", through).limit(1001),
        client.from("shift_rotation_exceptions")
          .select("*").eq("user_id", owner)
          .gte("occurrence_at", exceptionFrom + "T00:00:00Z")
          .lte("occurrence_at", exceptionThrough + "T00:00:00Z")
          .limit(1001),
      ]);

    if (tasks.error || rotations.error ||
        taskExceptions.error || shiftExceptions.error) {
      return { error: "Could not load recurrence rules." };
    }

    if (tasks.data.length > 100 || rotations.data.length > 100 ||
        taskExceptions.data.length > 1000 ||
        shiftExceptions.data.length > 1000) {
      return { error: "Too many rules or exceptions for one generation request." };
    }

    const skippedTasks = new Set(taskExceptions.data.map(
      (item) => `${item.rule_id}:${item.occurrence_on}`,
    ));

    const skippedShifts = new Set(shiftExceptions.data.map(
      (item) => `${item.rule_id}:${Date.parse(item.occurrence_at)}`,
    ));

    const taskRows = tasks.data.flatMap((rule) =>
      recurringDates({
        startsOn: rule.starts_on,
        frequency: rule.frequency,
        interval: rule.repeat_interval,
        endsOn: rule.ends_on ?? undefined,
      }, today, through)
        .filter((day) => !skippedTasks.has(`${rule.id}:${day}`))
        .map((day) => ({
          user_id: owner,
          title: rule.title,
          description: rule.description,
          priority: rule.priority,
          due_date: day,
          recurrence_rule_id: rule.id,
          occurrence_on: day,
        })),
    );

    const shiftRows = rotations.data.flatMap((rule) => {
      const from = localShiftInstant(today, "00:00", rule.time_zone);
      const until = localShiftInstant(
        nextDay, "00:00", rule.time_zone,
      );

      return rotationOccurrences({
        startsAt: rule.starts_at,
        workHours: rule.work_hours,
        restHours: rule.rest_hours,
      }, from, until)
        .filter((item) =>
          (!rule.ends_at ||
            Date.parse(item.startsAt) <= Date.parse(rule.ends_at)) &&
          !skippedShifts.has(`${rule.id}:${Date.parse(item.startsAt)}`),
        )
        .map((item) => ({
          user_id: owner,
          title: rule.title,
          time_zone: rule.time_zone,
          starts_at: item.startsAt,
          ends_at: item.endsAt,
          rotation_rule_id: rule.id,
          occurrence_at: item.startsAt,
        }));
    });

    let insertedTasks = 0;
    let insertedShifts = 0;

    for (let index = 0; index < taskRows.length; index += 100) {
      const { data, error } = await client.from("tasks")
        .upsert(taskRows.slice(index, index + 100), {
          onConflict: "user_id,recurrence_rule_id,occurrence_on",
          ignoreDuplicates: true,
        }).select("id");

      if (error) throw new Error("Task generation failed.");
      insertedTasks += data.length;
    }

    for (let index = 0; index < shiftRows.length; index += 100) {
      const { data, error } = await client.from("work_shifts")
        .upsert(shiftRows.slice(index, index + 100), {
          onConflict: "user_id,rotation_rule_id,occurrence_at",
          ignoreDuplicates: true,
        }).select("id");

      if (error) throw new Error("Shift generation failed.");
      insertedShifts += data.length;
    }

    refreshSchedules();

    return {
      message: `Created ${insertedTasks} tasks and ${insertedShifts} shifts. Existing occurrences were preserved.`,
    };
  } catch {
    refreshSchedules();
    return {
      error: "Generation could not finish. Some occurrences may have been saved. Retry safely to fill missing occurrences.",
    };
  }
}

export async function setRecurrencePaused(
  kind: "task" | "shift",
  id: string,
  paused: boolean,
  _previous: RecurrenceState,
  form: FormData,
): Promise<RecurrenceState> {
  void _previous;
  void form;

  const session = await calendarSession(true);

  if (!session) {
    return { error: "Your session has expired." };
  }

  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    return { error: "Invalid recurrence rule." };
  }

  if (kind !== "task" && kind !== "shift") {
    return { error: "Invalid schedule type." };
  }

  const values = {
    paused_at: paused ? new Date().toISOString() : null,
    updated_at: new Date().toISOString(),
  };

  const { client, owner } = session;

  const response = kind === "task"
    ? await client.from("task_recurrence_rules")
        .update(values)
        .eq("id", id)
        .eq("user_id", owner)
        .select("id")
        .maybeSingle()
    : await client.from("shift_rotation_rules")
        .update(values)
        .eq("id", id)
        .eq("user_id", owner)
        .select("id")
        .maybeSingle();

  if (response.error || !response.data) {
    return { error: "Could not update this schedule." };
  }

  refreshSchedules();

  return {
    message: paused
      ? "Schedule paused. Existing occurrences were preserved."
      : "Schedule resumed. Generate occurrences when ready.",
  };
}

export async function setRecurrenceArchived(
  kind: "task" | "shift",
  id: string,
  version: string,
  archived: boolean,
  _previous: RecurrenceState,
  form: FormData,
): Promise<RecurrenceState> {
  void _previous;
  void form;

  const session = await calendarSession(true);

  if (!session) return { error: "Your session has expired." };

  if (!/^[0-9a-f-]{36}$/i.test(id) ||
      !Number.isFinite(Date.parse(version)) ||
      !["task", "shift"].includes(kind)) {
    return { error: "Invalid schedule." };
  }

  const values = {
    archived_at: archived ? new Date().toISOString() : null,
    paused_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  const table = kind === "task"
    ? "task_recurrence_rules"
    : "shift_rotation_rules";

  const { data, error } = await session.client
    .from(table)
    .update(values)
    .eq("id", id)
    .eq("user_id", session.owner)
    .eq("updated_at", version)
    .select("id")
    .maybeSingle();

  if (error || !data) {
    return { error: "Schedule changed. Refresh and try again." };
  }

  refreshSchedules();

  return {
    message: archived
      ? "Schedule archived. Existing occurrences were preserved."
      : "Schedule restored in paused state. Resume when ready.",
  };
}

export async function createRecurringTask(
  previous: RecurrenceState,
  form: FormData,
) {
  return saveRecurringTask(null, previous, form);
}

export async function createShiftRotation(
  previous: RecurrenceState,
  form: FormData,
) {
  return saveShiftRotation(null, previous, form);
}

export async function editRecurringTask(
  id: string,
  version: string,
  previous: RecurrenceState,
  form: FormData,
) {
  return saveRecurringTask({ id, version }, previous, form);
}

export async function editShiftRotation(
  id: string,
  version: string,
  previous: RecurrenceState,
  form: FormData,
) {
  return saveShiftRotation({ id, version }, previous, form);
}
