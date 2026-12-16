import { calendarDate, addCalendarDays } from "./calendar-model";

export function monthBounds(day: string) {
  if (!calendarDate(day)) throw new Error("Invalid calendar date.");

  const start = day.slice(0, 7) + "-01";
  const next = new Date(start + "T00:00:00Z");
  next.setUTCMonth(next.getUTCMonth() + 1);

  const end = new Date(next.valueOf() - 86400000)
    .toISOString().slice(0, 10);

  return { start, end };
}

export function monthMove(day: string, offset: number) {
  const { start } = monthBounds(day);
  const date = new Date(start + "T00:00:00Z");
  date.setUTCMonth(date.getUTCMonth() + offset);
  return calendarDate(date.toISOString().slice(0, 10));
}

export function monthCells(day: string) {
  const { start, end } = monthBounds(day);
  const first = new Date(start).getUTCDay();
  const offset = (first + 6) % 7;
  const count = Number(end.slice(-2));
  const length = Math.ceil((offset + count) / 7) * 7;

  return Array.from({ length }, (_, index) => {
    const date = addCalendarDays(start, index - offset);
    return {
      date,
      inMonth: Boolean(date && date >= start && date <= end)
    };
  });
}