import { randomUUID } from "node:crypto";
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Clock } from "lucide-react";
import { Alert } from "@/components/ui/feedback";
import { Button } from "@/components/ui/button";
import { FormLabel, TextInput } from "@/components/ui/fields";
import { PageIntro, WorkspaceEmpty, WorkspaceLoading } from "@/components/workspace/shared";
import { CalendarControl, CalendarRefresh } from "@/features/calendar/calendar-controls";
import { calendarSession, calendarTimeZone } from "@/features/calendar/calendar-data";
import { addCalendarDays, agendaDays, agendaLimit, calendarDate, calendarHref, calendarLabel, calendarToday, shiftFormValue, shiftHref } from "@/features/calendar/calendar-model";
import { removeShift } from "@/features/calendar/shift-actions";
import { loadShifts } from "@/features/calendar/shift-data";
import { ShiftForm } from "@/features/calendar/shift-form";
import "@/features/calendar/calendar.css";

export const metadata = { title: "Work schedules · HelpNote" };
type Props = { searchParams: Promise<{ date?: string | string[]; notice?: string | string[]; new?: string | string[] }> };

async function ShiftsContent({ searchParams }: Props) {
  const params = await searchParams;
  const session = await calendarSession();
  if (!session) redirect("/login");
  const zone = await calendarTimeZone(session).catch(() => null);
  const today = zone ? calendarToday(new Date(), zone) : null;
  const start = calendarDate(params.date) ?? today;
  const end = start ? addCalendarDays(start, agendaDays - 1) ?? "9999-12-31" : null;
  const shifts = zone && start && end ? await loadShifts(session, start, end).catch(() => null) : null;
  if (!start || !end || !zone || !shifts) return <div className="ws-page">
    <PageIntro title="Work schedules" />
    <Alert tone="error" title="Could not open work schedules."><Link href="/shifts">Try again</Link></Alert>
  </div>;
  const earlier = addCalendarDays(start, -agendaDays);
  const later = addCalendarDays(start, agendaDays);
  return <div className="ws-page hn-calendar">
    <CalendarRefresh />
    <PageIntro title="Work schedules" description="Schedule one-off shifts. Set a later end date for an overnight shift."
      aside={<Link href={calendarHref(start)} className="hn-button" data-variant="outline">Open calendar</Link>} />
    {params.notice === "saved" && <Alert tone="success" title="Shift saved." />}
    <section className="ws-surface hn-calendar-section" aria-labelledby="work-shifts">
      <div className="ws-section-heading"><h2 id="work-shifts">Shifts</h2></div>
      <nav className="ws-inline-actions hn-calendar-nav" aria-label="Shift dates">
        {earlier && <Link href={shiftHref(earlier)} className="hn-button" data-variant="outline">Previous week</Link>}
        <Link href="/shifts" className="hn-button" data-variant="outline">Today</Link>
        {later && <Link href={shiftHref(later)} className="hn-button" data-variant="outline">Next week</Link>}
      </nav>
      <form method="get" action="/shifts" className="ws-inline-actions hn-calendar-date">
        <div className="ws-field">
          <FormLabel htmlFor="shifts-date">Starting date</FormLabel>
          <TextInput key={start} id="shifts-date" type="date" name="date" required defaultValue={start} />
        </div>
        <Button type="submit" variant="outline">Go to date</Button>
      </form>
      <p className="hn-calendar-note"><time dateTime={start}>{calendarLabel(start)}</time> to <time dateTime={end}>{calendarLabel(end)}</time></p>
      {params.new === "1" ? <div className="hn-calendar-edit">
        <ShiftForm key={start} id={randomUUID()}
          initial={{ title: "", starts_on: start, start_time: "", ends_on: start, end_time: "", time_zone: zone }} />
        <Link href={shiftHref(start)} className="hn-button" data-variant="ghost">Cancel</Link>
      </div> : <Link href={shiftHref(start) + "&new=1"} className="hn-button" data-variant="outline">Add shift</Link>}
      {!shifts.length && <WorkspaceEmpty icon={Clock} title="No shifts in these dates">Add a shift or choose another week.</WorkspaceEmpty>}
      <ul className="hn-calendar-list">
        {shifts.slice(0, agendaLimit).map((shift) => {
          const from = shiftFormValue(shift.starts_at, shift.time_zone);
          const to = shiftFormValue(shift.ends_at, shift.time_zone);
          return <li key={shift.id} className="hn-calendar-item">
            <div>
              <strong>{shift.title}</strong>
              <p><time dateTime={shift.starts_at}>{calendarLabel(from.date)} {from.time}</time> to <time dateTime={shift.ends_at}>{calendarLabel(to.date)} {to.time}</time> · {shift.time_zone}</p>
            </div>
            <details className="hn-calendar-edit">
              <summary aria-label={"Edit " + shift.title}>Edit</summary>
              <ShiftForm key={shift.updated_at} id={shift.id} version={shift.updated_at}
                initial={{ title: shift.title, starts_on: from.date, start_time: from.time, ends_on: to.date, end_time: to.time, time_zone: shift.time_zone }} />
              <CalendarControl action={removeShift.bind(null, shift.id, shift.updated_at)} label={"Remove " + shift.title}>Remove shift</CalendarControl>
            </details>
          </li>;
        })}
      </ul>
      {shifts.length > agendaLimit && <p className="hn-calendar-note">Some shifts are hidden. Choose a later starting date to see more.</p>}
    </section>
  </div>;
}

export default function ShiftsPage(props: Props) {
  return <Suspense fallback={<WorkspaceLoading />}><ShiftsContent {...props} /></Suspense>;
}
