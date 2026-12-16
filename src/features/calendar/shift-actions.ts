"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isProjectId } from "@/features/projects/project-model";
import type { WorkspaceActionState } from "@/features/projects/workspace-form";
import { text } from "@/features/projects/workspace-model";
import { calendarSession } from "./calendar-data";
import { localShiftInstant, shiftHref, validateShiftZone } from "./calendar-model";

export async function saveShift(id: string, version: string | null, _previous: WorkspaceActionState, form: FormData): Promise<WorkspaceActionState> {
  const session = await calendarSession(true);
  if (!session || !isProjectId(id)) return { error: "This shift is unavailable." };
  let startsOn: string;
  let values: { title: string; starts_at: string; ends_at: string; time_zone: string };
  try {
    const timeZone = validateShiftZone(text(form, "time_zone", 100, true));
    if (!timeZone) return { error: "Enter a valid IANA time zone, such as Africa/Lagos." };
    startsOn = text(form, "starts_on", 10, true);
    const startsAt = localShiftInstant(startsOn, text(form, "start_time", 5, true), timeZone);
    const endsAt = localShiftInstant(text(form, "ends_on", 10, true), text(form, "end_time", 5, true), timeZone);
    const duration = Date.parse(endsAt) - Date.parse(startsAt);
    if (duration <= 0 || duration > 48 * 3_600_000) {
      return { error: "A shift must end after it starts and last at most 48 hours." };
    }
    values = { title: text(form, "title", 180, true), starts_at: startsAt, ends_at: endsAt, time_zone: timeZone };
  } catch (error) {
    return { error: (error as Error).message };
  }
  const { client, owner } = session;
  const query = client.from("work_shifts");
  const response = version === null
    ? await query.upsert({ ...values, id, user_id: owner }, { onConflict: "id", ignoreDuplicates: true })
    : await query.update(values).eq("id", id).eq("user_id", owner).eq("updated_at", version).select("id").maybeSingle();
  if (response.error) return { error: "Could not save this shift. Your edits are still available." };
  if (version !== null && !response.data) return { error: "This shift changed. Reopen it before editing." };
  revalidatePath("/shifts");
  revalidatePath("/calendar");
  redirect(shiftHref(startsOn) + "&notice=saved");
}

export async function removeShift(id: string, version: string): Promise<WorkspaceActionState> {
  const session = await calendarSession(true);
  if (!session || !isProjectId(id)) return { error: "This shift is unavailable." };
  const { data, error } = await session.client.from("work_shifts").delete().eq("id", id)
    .eq("user_id", session.owner).eq("updated_at", version).select("id").maybeSingle();
  if (error || !data) return { error: "Could not remove this shift. Refresh work schedules and try again." };
  revalidatePath("/shifts");
  revalidatePath("/calendar");
  return {};
}
