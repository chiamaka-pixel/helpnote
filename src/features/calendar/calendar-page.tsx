import { randomUUID } from "node:crypto";
import Link from "next/link";
import { Bell } from "lucide-react";
import { Badge, Alert } from "@/components/ui/feedback";
import { FormLabel, TextInput } from "@/components/ui/fields";
import { Button } from "@/components/ui/button";
import { PageIntro, WorkspaceEmpty } from "@/components/workspace/shared";
import { WorkspaceForm, type FormField } from "@/features/projects/workspace-form";
import { acknowledgeTaskReminder, removeCalendarEntry, saveCalendarEntry, setTaskReminder } from "./calendar-actions";
import { CalendarControl, CalendarRefresh, CreateCalendarEntry } from "./calendar-controls";
import { addCalendarDays, agendaDays, calendarHref, calendarLabel, shiftFormValue, shiftHref } from "./calendar-model";
import type { CalendarData } from "./calendar-data";
import type { CalendarMonthData } from "./month-data";
import { CalendarMonth } from "./calendar-month";

const entryFields: FormField[] = [
  { name: "title", label: "Entry title", required: true, max: 180 },
  { name: "event_date", label: "Date", type: "date", required: true },
];

export function CalendarPage({ data, month, saved, adding }: {
  data: CalendarData;
  month: CalendarMonthData | null;
  saved: boolean;
  adding: boolean;
}) {
  const { start, end, today, zone, entries, tasks, reminders, shifts, agendaLimited, remindersLimited, enabledTaskIds, sharedDates, sharedLimited } = data;
  const earlier = addCalendarDays(start, -agendaDays);
  const later = addCalendarDays(start, agendaDays);
  const days = Array.from(new Set([
    start,
    ...tasks.flatMap((task) => task.due_date ? [task.due_date] : []),
    ...entries.map(({ event_date }) => event_date),
    ...(sharedDates??[]).map(item=>item.day),
    ...Array.from({ length: agendaDays }, (_, index) => addCalendarDays(start, index))
      .filter((day): day is string => day !== null && Boolean(shifts?.some((shift) => shift.starts_on <= day && day <= shift.ends_on))),
  ])).sort();
  return <div className="ws-page hn-calendar">
    <CalendarRefresh />
    <PageIntro title="Calendar" description="Plan your month, manage deadlines and organize your work schedule." />
    {saved && <Alert tone="success" title="Calendar entry saved." />}
    <CalendarMonth selected={start} today={today} data={month} />
    <section id="reminders" className="ws-surface hn-calendar-section" aria-labelledby="calendar-reminders">
      <div className="ws-section-heading"><h2 id="calendar-reminders">Reminders</h2></div>
      {reminders.length ? <ul className="hn-calendar-list">
        {reminders.map((reminder) => <li className="hn-calendar-item" key={reminder.task_id}>
          <div>
            <Link href={"/tasks?id=" + reminder.task_id}>{reminder.title}</Link>
            <p><time dateTime={reminder.due_date}>{calendarLabel(reminder.due_date)}</time></p>
          </div>
          <Badge tone={reminder.due_date < today ? "warning" : "information"}>{reminder.due_date < today ? "Overdue" : "Due today"}</Badge>
          <CalendarControl action={acknowledgeTaskReminder.bind(null, reminder.task_id, reminder.due_date)}
            label={"Acknowledge reminder for " + reminder.title}>Acknowledge</CalendarControl>
        </li>)}
      </ul> : <WorkspaceEmpty icon={Bell} title="No reminders due">Turn on a reminder beside an open task in the agenda.</WorkspaceEmpty>}
      {remindersLimited && <p className="hn-calendar-note">Acknowledge a due reminder to reveal the next one.</p>}
    </section>
    <section id="agenda" className="ws-surface hn-calendar-section" aria-labelledby="calendar-agenda">
      <div className="ws-section-heading"><h2 id="calendar-agenda">Agenda starting {calendarLabel(start)}</h2></div>
      <nav className="ws-inline-actions hn-calendar-nav" aria-label="Agenda dates">
        {earlier && <Link href={calendarHref(earlier)} className="hn-button" data-variant="outline">Previous week</Link>}
        <Link href="/calendar" className="hn-button" data-variant="outline">Today</Link>
        {later && <Link href={calendarHref(later)} className="hn-button" data-variant="outline">Next week</Link>}
      </nav>
      <form method="get" action="/calendar" className="ws-inline-actions hn-calendar-date">
        <div className="ws-field">
          <FormLabel htmlFor="agenda-date">Starting date</FormLabel>
          <TextInput key={start} id="agenda-date" type="date" name="date" required defaultValue={start} />
        </div>
        <Button type="submit" variant="outline">Go to date</Button>
      </form>
      <p className="hn-calendar-note"><time dateTime={start}>{calendarLabel(start)}</time> to <time dateTime={end}>{calendarLabel(end)}</time> · {zone}</p>
      {adding ? <div className="hn-calendar-edit">
        <CreateCalendarEntry key={start} draftId={randomUUID()} day={start} fields={entryFields} />
        <Link href={calendarHref(start)} className="hn-button" data-variant="ghost">Cancel</Link>
      </div> : <Link href={calendarHref(start) + "&new=1"} className="hn-button" data-variant="outline">Add calendar entry</Link>}
      {shifts === null && <Alert tone="warning" title="Work schedules could not load.">
        <Link href={shiftHref(start)}>Open work schedules</Link>
      </Alert>}
      {sharedDates===null&&<Alert tone="warning" title="Linked workspace dates could not load." />}
      {days.map((day) => <section className="hn-calendar-day" key={day}>
        <h3><time dateTime={day}>{calendarLabel(day)}</time></h3>
        {!tasks.some((task) => task.due_date === day) &&
          !entries.some((entry) => entry.event_date === day) &&
          !sharedDates?.some(item=>item.day===day) &&
          !shifts?.some((shift) => shift.starts_on <= day && day <= shift.ends_on) &&
          <p className="hn-calendar-note">Nothing scheduled for this date.</p>}
        <ul className="hn-calendar-list">
          {tasks.filter(({ due_date }) => due_date === day).map((task) => {
            const enabled = enabledTaskIds.has(task.id);
            const label = enabled ? "Turn off reminder" : "Remind me on due date";
            return <li key={task.id} className="hn-calendar-item">
              <Link href={"/tasks?id=" + task.id}>{task.title}</Link>
              <Badge tone={task.status === "completed" ? "success" : "neutral"}>{task.status === "completed" ? "Completed task" : "Task"}</Badge>
              {task.status === "open" && <CalendarControl action={setTaskReminder.bind(null, task.id, day, !enabled)}
                label={label + " for " + task.title}>{label}</CalendarControl>}
            </li>;
          })}
          {entries.filter(({ event_date }) => event_date === day).map((entry) => <li key={entry.id} className="hn-calendar-item">
            <span>{entry.title}</span>
            <Badge>All day</Badge>
            <details className="hn-calendar-edit">
              <summary aria-label={"Edit " + entry.title}>Edit</summary>
              <WorkspaceForm key={entry.updated_at} action={saveCalendarEntry.bind(null, entry.id, entry.updated_at)}
                fields={entryFields} initial={entry} submit="Save changes" heading="Edit all-day entry" />
              <CalendarControl action={removeCalendarEntry.bind(null, entry.id, entry.updated_at)}
                label={"Remove " + entry.title}>Remove entry</CalendarControl>
            </details>
          </li>)}
          {sharedDates?.filter(item=>item.day===day).map(item=><li className="hn-calendar-item" key={item.key}>
            <div><Link href={item.href} prefetch={false}>{item.title}</Link><p>{item.label}</p></div>
            <Badge>Linked date</Badge>
          </li>)}
          {shifts?.filter((shift) => shift.starts_on <= day && day <= shift.ends_on).map((shift) => <li key={shift.id} className="hn-calendar-item">
            <div>
              <Link href={shiftHref(shift.starts_on)}>{shift.title}</Link>
              <p>{day === shift.starts_on ? "Starts " + shiftFormValue(shift.starts_at, shift.time_zone).time : "Continues"} · {shift.time_zone}</p>
            </div>
            <Badge>Shift</Badge>
          </li>)}
        </ul>
      </section>)}

      {(agendaLimited || sharedLimited) && <p className="hn-calendar-note">Some items are hidden. Choose a later starting date to see more.</p>}
    </section>
  </div>;
}
