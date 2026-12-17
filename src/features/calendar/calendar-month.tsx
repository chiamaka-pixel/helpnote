
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { calendarHref, calendarLabel } from "./calendar-model";
import { monthCells, monthMove } from "./month-model";
import type { CalendarMonthData } from "./month-data";

type Props = {
  selected: string;
  today: string;
  data: CalendarMonthData | null;
};

export function CalendarMonth({ selected, today, data }: Props) {
  const previous = monthMove(selected, -1);
  const next = monthMove(selected, 1);

  const heading = new Intl.DateTimeFormat(undefined, {
    month: "long", year: "numeric", timeZone: "UTC"
  }).format(new Date(selected));

  const cells = monthCells(selected);

  return (
    <section className="ws-surface hn-month"
      aria-labelledby="month-heading">

      <div className="hn-month-toolbar">
        <div>
          <p className="hn-month-eyebrow">MONTHLY PLANNER</p>
          <h2 id="month-heading">{heading}</h2>
        </div>

        <div className="ws-inline-actions">
          {previous && (
            <a className="hn-button" data-variant="outline"
              href={calendarHref(previous)}
              aria-label="Previous month">
              <ChevronLeft size={17} /> <span>Previous</span>
            </a>
          )}

          <a className="hn-button" data-variant="outline"
            href="/calendar">Today</a>

          {next && (
            <a className="hn-button" data-variant="outline"
              href={calendarHref(next)}
              aria-label="Next month">
              <span>Next</span> <ChevronRight size={17} />
            </a>
          )}

          <a className="hn-button"
            href={calendarHref(selected) + "&new=1#calendar-agenda"}>
            <Plus size={16} /> New event
          </a>
        </div>
      </div>

      <div className="hn-month-grid">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
          .map((day) => (
            <div className="hn-month-weekday" key={day}>{day}</div>
          ))}

        {cells.map(({ date, inMonth }, index) => {
          if (!date || !inMonth) {
            return <div className="hn-month-blank"
              key={"blank-" + index} aria-hidden="true" />;
          }

          const tasks = data?.tasks.filter(
            (task) => task.due_date === date
          ) ?? [];

          const events = data?.events.filter(
            (event) => event.event_date === date
          ) ?? [];

          const shifts = data?.shifts?.filter(
            (shift) => shift.starts_on <= date && date <= shift.ends_on
          ) ?? [];

          const labels = [
            ...(data?.sharedDates??[]).filter(item=>item.day===date).map(item=>({key:item.key,title:item.title,kind:"event"})),
            ...tasks.map((task) => ({
              key: "task-" + task.id,
              title: task.title,
              kind: "task"
            })),
            ...events.map((event) => ({
              key: "event-" + event.id,
              title: event.title,
              kind: "event"
            })),
            ...shifts.map((shift) => ({
              key: "shift-" + shift.id,
              title: shift.title,
              kind: "shift"
            }))
          ];

          return (
            <a key={date}
              className="hn-month-day"
              data-selected={date === selected || undefined}
              data-today={date === today || undefined}
              aria-current={date === selected ? "date" : undefined}
              aria-label={
                calendarLabel(date) +
                (data
                  ? `, ${tasks.length} tasks, ${events.length} calendar events, ${data.sharedDates?.filter(item=>item.day===date).length??0} linked dates` +
                    (data.shifts ? `, ${shifts.length} shifts` : "")
                  : ", records unavailable")
              }
              href={calendarHref(date)}>

              <span className="hn-month-number">
                {Number(date.slice(-2))}
              </span>

              <span className="hn-month-items">
                {labels.slice(0, 2).map((item) => (
                  <span key={item.key}
                    className="hn-month-item"
                    data-kind={item.kind}>
                    <i aria-hidden="true" />
                    <span>{item.title}</span>
                  </span>
                ))}

                {labels.length > 2 && (
                  <small>+{labels.length - 2} more</small>
                )}
              </span>
            </a>
          );
        })}
      </div>

      <div className="hn-month-legend">
        <span data-kind="task"><i /> Tasks</span>
        <span data-kind="event"><i /> Events</span>
        <span data-kind="event"><i /> Linked deadlines</span>
        <span data-kind="shift"><i /> Work shifts</span>
      </div>

      {!data && (
        <p className="hn-calendar-note" role="status">
          Monthly records could not load. The agenda is still available.
        </p>
      )}

      {data && data.shifts === null && (
        <p className="hn-calendar-note">
          Work shift indicators are temporarily unavailable.
        </p>
      )}
      {data && data.sharedDates===null && <p className="hn-calendar-note" role="status">Linked dates are temporarily unavailable.</p>}

      {data?.limited && (
        <p className="hn-calendar-note">
          Monthly indicators may be incomplete.
          Select a date to inspect its agenda.
        </p>
      )}

      <div className="hn-month-selected">
        <div>
          <small>Selected date</small>
          <strong>{calendarLabel(selected)}</strong>
        </div>
        <a href="#calendar-agenda"
          className="hn-button" data-variant="outline">
          View agenda
        </a>
      </div>
    </section>
  );
}