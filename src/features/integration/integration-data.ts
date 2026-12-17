import "server-only";
import type { calendarSession } from "@/features/calendar/calendar-data";
import { dateLinks } from "./integration-model";

type Session = NonNullable<Awaited<ReturnType<typeof calendarSession>>>;

export async function loadSharedDates({client, owner}: Session, start: string, end: string, zone: string) {
  if (!owner) return null;
  const response = await client.rpc("helpnote_integration_dates", {p_from:start,p_through:end,p_zone:zone});
  if(response.error) return null;
  const rows=response.data??[];
  return {items:dateLinks(rows.slice(0,500)),limited:rows.length>500};
}

export async function loadIntegrationSummary(session: Session | null) {
  if(!session) return null;
  const response=await session.client.rpc("helpnote_integration_summary",{});
  if(response.error) return null;
  return Object.fromEntries((response.data??[]).map(row=>[row.metric,Number(row.value)]));
}
