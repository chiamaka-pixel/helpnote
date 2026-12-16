import "server-only";
import { result } from "@/lib/supabase/workspace-data";
import type { calendarSession } from "./calendar-data";
import { agendaLimit } from "./calendar-model";

export async function loadShifts({ client, owner }: NonNullable<Awaited<ReturnType<typeof calendarSession>>>, start: string, end: string) {
  return result(await client.from("work_shifts").select("id,title,time_zone,starts_at,ends_at,starts_on,ends_on,updated_at")
    .eq("user_id", owner).lte("starts_on", end).gte("ends_on", start).order("starts_at").order("id").limit(agendaLimit + 1));
}

export type Shift = Awaited<ReturnType<typeof loadShifts>>[number];
