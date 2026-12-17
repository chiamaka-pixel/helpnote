import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Alert } from "@/components/ui/feedback";
import { PageIntro, WorkspaceLoading } from "@/components/workspace/shared";
import { calendarSession, loadCalendar } from "@/features/calendar/calendar-data";
import { CalendarPage as CalendarWorkspace } from "@/features/calendar/calendar-page";
import "@/features/calendar/calendar.css";
import { loadCalendarMonth } from "@/features/calendar/month-data";

export const metadata = { title: "Calendar · HelpNote" };
type Props = { searchParams: Promise<{ date?: string | string[]; notice?: string | string[]; new?: string | string[] }> };

async function CalendarContent({ searchParams }: Props) {
  const params = await searchParams;
  const session = await calendarSession();
  if (!session) redirect("/login");
  const data = await loadCalendar(session, params.date).catch(() => null);
  if (!data) return <div className="ws-page">
    <PageIntro title="Calendar" />
    <Alert tone="error" title="Could not open the calendar.">
      <Link href="/calendar">Try again</Link>
    </Alert>
  </div>;
  const month = await loadCalendarMonth(session, data.start).catch(() => null);
  return <CalendarWorkspace data={data} month={month}
    saved={params.notice === "saved"} adding={params.new === "1"} />;
}

export default function CalendarPage(props: Props) {
  return <Suspense fallback={<WorkspaceLoading />}><CalendarContent {...props} /></Suspense>;
}
