"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { calendarDate, calendarToday, calendarZone } from "@/features/calendar/calendar-model";
import { projectSession } from "@/features/projects/project-data";
import { isProjectId } from "@/features/projects/project-model";
import { date, option, text } from "@/features/projects/workspace-model";
import type { WorkspaceActionState } from "@/features/projects/workspace-form";
import { personalGoalPriorities, personalGoalStatuses } from "./goal-model";
import { habitSchedules, type HabitOutcome } from "./habit-model";

async function ownerToday(session: NonNullable<Awaited<ReturnType<typeof projectSession>>>) {
  const { data } = await session.client.from("user_settings").select("time_zone").eq("user_id", session.owner).maybeSingle();
  return calendarToday(new Date(), calendarZone(data?.time_zone));
}

export async function createHabit(id: string, _state: WorkspaceActionState, form: FormData): Promise<WorkspaceActionState> {
  const session = await projectSession(true);
  if (!session || !isProjectId(id)) return { error: "Sign in to save a habit." };
  let title;
  let begins;
  let schedule: keyof typeof habitSchedules;
  try {
    title = text(form, "title", 180, true);
    begins = date(form, "starts_on");
    const candidate = text(form, "schedule", 12, true);
    if (!Object.hasOwn(habitSchedules, candidate)) return { error: "Choose a schedule." };
    schedule = candidate as keyof typeof habitSchedules;
  } catch { return { error: "Check the habit title and start date." }; }
  const starts_on = begins ?? await ownerToday(session);
  const weekdays = [...habitSchedules[schedule].days];
  const habits = session.client.from("personal_habits");
  const { error } = await habits
    .upsert({ id, user_id: session.owner, title, starts_on, weekdays }, { onConflict: "id", ignoreDuplicates: true });
  if (error) return { error: "Could not save the habit. Try again." };
  const saved = await habits.select("title,starts_on,weekdays").eq("id", id).eq("user_id", session.owner).maybeSingle();
  if (!saved.data) return { error: "Could not confirm the habit save. Try the same form again." };
  if (saved.data.title !== title || saved.data.starts_on !== starts_on || saved.data.weekdays.join(",") !== weekdays.join(",")) {
    return { error: "This form already saved a habit. Reopen it from the list." };
  }
  revalidatePath("/habits");
  redirect("/habits?notice=saved");
}

export async function setHabitDay(id: string, day: string, outcome: HabitOutcome | "clear"): Promise<WorkspaceActionState> {
  const session = await projectSession(true);
  if (!session || !isProjectId(id) || !calendarDate(day) || !["done", "skipped", "clear"].includes(outcome)) {
    return { error: "Choose a valid habit and date." };
  }
  const { data, error } = await session.client.from("personal_habits").select("id")
    .eq("id", id).eq("user_id", session.owner).is("archived_at", null).maybeSingle();
  if (error || !data) return { error: "This habit is archived or unavailable." };
  const entries = session.client.from("personal_habit_days");
  const { error: saveError } = outcome === "clear"
    ? await entries.delete().eq("user_id", session.owner).eq("habit_id", id).eq("day", day)
    : await entries.upsert({ user_id: session.owner, habit_id: id, day, outcome }, { onConflict: "user_id,habit_id,day" });
  if (saveError) return { error: "Could not update this habit day. Check whether it is scheduled and has started." };
  revalidatePath("/habits");
  revalidatePath("/");
  return {};
}

export async function archivePersonalItem(
  table: "personal_habits" | "personal_goals", id: string, version: string, archive: boolean,
): Promise<WorkspaceActionState> {
  const session = await projectSession(true);
  if (!session || !isProjectId(id) || (table !== "personal_habits" && table !== "personal_goals")) return { error: "This item is unavailable." };
  const { data, error } = await session.client.from(table).update({ archived_at: archive ? new Date().toISOString() : null })
    .eq("id", id).eq("user_id", session.owner).eq("updated_at", version).select("id").maybeSingle();
  if (error || !data) return { error: "This item changed or could not be updated. Reopen the page and try again." };
  const href = table === "personal_habits" ? "/habits" : "/goals";
  revalidatePath(href);
  redirect(archive ? `${href}?view=archive&notice=archived` : `${href}?notice=restored`);
}

export async function savePersonalGoal(
  id: string, version: string | null, _state: WorkspaceActionState, form: FormData,
): Promise<WorkspaceActionState> {
  const session = await projectSession(true);
  if (!session || !isProjectId(id)) return { error: "This goal is unavailable." };
  let details;
  try {
    const title = text(form, "title", 180, true);
    const description = text(form, "description", 4000);
    const success_criteria = text(form, "success_criteria", 2000);
    const progress_notes = text(form, "progress_notes", 4000);
    const starts_on = date(form, "starts_on");
    const target_on = date(form, "target_on");
    const status = option(personalGoalStatuses, text(form, "status", 12, true));
    const priority = option(personalGoalPriorities, text(form, "priority", 6, true));
    const task_id = text(form, "task_id", 36) || null;
    const milestone_id = text(form, "milestone_id", 36) || null;
    if (!status || !priority || (task_id && !isProjectId(task_id)) || (milestone_id && !isProjectId(milestone_id))) return { error: "Check the goal status and links." };
    if (starts_on && target_on && starts_on > target_on) return { error: "The target date must be on or after the start date." };
    details = { title, description, success_criteria, progress_notes, starts_on, target_on, status, priority, task_id, milestone_id };
  } catch { return { error: "Check the goal fields and dates." }; }
  const goals = session.client.from("personal_goals");
  const [previous, milestone] = await Promise.all([
    version ? goals.select("completed_on").eq("id", id).eq("user_id", session.owner).eq("updated_at", version)
      .is("archived_at", null).maybeSingle() : null,
    details.milestone_id ? session.client.from("project_milestones").select("project_id").eq("id", details.milestone_id)
      .eq("user_id", session.owner).maybeSingle() : null,
  ]);
  if (version && !previous?.data) return { error: "This goal changed. Keep a copy of your edits and reopen it." };
  if (details.milestone_id && !milestone?.data) return { error: "The selected milestone is unavailable." };
  const completed_on = details.status === "completed" ? (previous?.data?.completed_on ?? await ownerToday(session)) : null;
  const values = { ...details, completed_on, milestone_project_id: milestone?.data?.project_id ?? null };
  if (version) {
    const { data, error } = await goals.update(values).eq("id", id).eq("user_id", session.owner)
      .eq("updated_at", version).is("archived_at", null).select("id").maybeSingle();
    if (error || !data) return { error: "Could not save the goal. Check its links or reopen it if it changed." };
  } else {
    const { error } = await goals.upsert({ ...values, id, user_id: session.owner }, { onConflict: "id", ignoreDuplicates: true });
    if (error) return { error: "Could not create the goal. Check its links and try again." };
    const saved = await goals.select("title,description,success_criteria,progress_notes,status,priority,starts_on,target_on,task_id,milestone_id")
      .eq("id", id).eq("user_id", session.owner).maybeSingle();
    if (!saved.data) return { error: "Could not confirm the goal save. Try the same form again." };
    const row = saved.data;
    if ((Object.keys(details) as (keyof typeof details)[]).some((key) => row[key] !== details[key])) {
      return { error: "This form already saved a goal. Reopen it from the list to edit it." };
    }
  }
  revalidatePath("/goals");
  redirect("/goals?notice=saved");
}
