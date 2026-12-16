export const agendaLimit = 100;
export const agendaDays = 7;
export const defaultCalendarZone = "Africa/Lagos";

export function calendarZone(preference: string | null | undefined) {
  if (!preference) return defaultCalendarZone;
  try {
    return new Intl.DateTimeFormat("en", { timeZone: preference }).resolvedOptions().timeZone;
  } catch {
    return defaultCalendarZone;
  }
}

export function calendarDate(value: unknown): string | null {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000")) return null;
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === value ? value : null;
}

export function calendarToday(now: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
  return ["year", "month", "day"].map((name) => parts.find(({ type }) => type === name)?.value.padStart(name === "year" ? 4 : 2, "0")).join("-");
}

export function addCalendarDays(value: string, days: number) {
  const next = new Date(Date.parse(value) + days * 86_400_000);
  return Number.isFinite(next.valueOf()) ? calendarDate(next.toISOString().slice(0, 10)) : null;
}

export function calendarLabel(value: string) {
  return new Intl.DateTimeFormat(undefined, { timeZone: "UTC", weekday: "short", month: "short", day: "numeric", year: "numeric" })
    .format(new Date(value));
}

export const calendarHref = (day: string) => "/calendar?date=" + encodeURIComponent(day);

function wallClock(instant: number, timeZone: string) {
  const fields = new Intl.DateTimeFormat("en", {
    timeZone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
  }).formatToParts(new Date(instant));
  const values = Object.fromEntries(fields.map(({ type, value }) => [type, value]));
  return values.year.padStart(4, "0") + "-" + values.month + "-" + values.day + "T" + values.hour + ":" + values.minute + ":" + values.second;
}

export function validateShiftZone(value: string) {
  try {
    if (!value) return null;
    const zone = new Intl.DateTimeFormat("en", { timeZone: value }).resolvedOptions().timeZone;
    return zone === "UTC" || zone.includes("/") ? zone : null;
  } catch {
    return null;
  }
}

export function localShiftInstant(date: string, time: string, zone: string) {
  if (!calendarDate(date) || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) {
    throw new Error("Enter a valid shift date and time.");
  }
  const wall = date + "T" + time + ":00";
  const nominal = Date.parse(wall + "Z");
  const offsets = new Set<number>();
  // Sample both sides of a possible offset transition and round-trip every candidate.
  for (const hours of [-36, -12, 0, 12, 36]) {
    const sample = nominal + hours * 3_600_000;
    offsets.add(Date.parse(wallClock(sample, zone) + "Z") - sample);
  }
  const candidates = [...offsets].map((offset) => nominal - offset).filter((instant) => wallClock(instant, zone) === wall);
  if (candidates.length !== 1) throw new Error("Choose an unambiguous time outside the local clock change.");
  return new Date(candidates[0]).toISOString();
}

export function shiftFormValue(value: string, timeZone: string) {
  const local = wallClock(Date.parse(value), validateShiftZone(timeZone) ?? "UTC");
  return { date: local.slice(0, 10), time: local.slice(11, 16) };
}

export const shiftHref = (day: string) => "/shifts?date=" + encodeURIComponent(day);
