export type RepeatFrequency = "daily" | "weekly" | "monthly";

export type RepeatRule = {
  startsOn: string;
  frequency: RepeatFrequency;
  interval: number;
  endsOn?: string;
};

const DAY = 86400000;
const HOUR = 3600000;

function parseDay(value: string): Date {
  const date = new Date(`${value}T00:00:00Z`);

  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    !Number.isFinite(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    throw new Error("Invalid calendar date.");
  }

  return date;
}

export function recurringDates(
  rule: RepeatRule,
  from: string,
  through: string,
): string[] {
  const anchor = parseDay(rule.startsOn);
  const first = parseDay(from);
  const last = parseDay(through);

  if (
    !Number.isInteger(rule.interval) ||
    rule.interval < 1 ||
    rule.interval > 365
  ) {
    throw new Error("Invalid repeat interval.");
  }

  if (!["daily", "weekly", "monthly"].includes(rule.frequency)) {
    throw new Error("Invalid repeat frequency.");
  }

  const end = rule.endsOn
    ? Math.min(last.getTime(), parseDay(rule.endsOn).getTime())
    : last.getTime();

  if (end < first.getTime()) return [];

  if (end - first.getTime() > 366 * DAY) {
    throw new Error("Select a date range of one year or less.");
  }

  const dates: string[] = [];
  const start = anchor.getTime();

  if (rule.frequency !== "monthly") {
    const step =
      rule.interval * DAY *
      (rule.frequency === "weekly" ? 7 : 1);

    const offset = Math.max(
      0,
      Math.ceil((first.getTime() - start) / step),
    );

    for (let time = start + offset * step; time <= end; time += step) {
      dates.push(new Date(time).toISOString().slice(0, 10));
    }

    return dates;
  }

  const monthDistance =
    (first.getUTCFullYear() - anchor.getUTCFullYear()) * 12 +
    first.getUTCMonth() - anchor.getUTCMonth();

  let index = Math.max(
    0,
    Math.floor(monthDistance / rule.interval),
  );

  while (true) {
    const month = new Date(anchor);
    month.setUTCDate(1);
    month.setUTCMonth(
      anchor.getUTCMonth() + index * rule.interval,
    );

    const monthEnd = new Date(month);
    monthEnd.setUTCMonth(monthEnd.getUTCMonth() + 1, 0);

    month.setUTCDate(
      Math.min(anchor.getUTCDate(), monthEnd.getUTCDate()),
    );

    if (month.getTime() > end) break;

    if (month >= first) {
      dates.push(month.toISOString().slice(0, 10));
    }

    index++;
  }

  return dates;
}

export type ShiftRotation = {
  startsAt: string;
  workHours: number;
  restHours: number;
};

export function rotationOccurrences(
  rule: ShiftRotation,
  from: string,
  through: string,
) {
  const anchor = Date.parse(rule.startsAt);
  const first = Date.parse(from);
  const last = Date.parse(through);

  if (![anchor, first, last].every(Number.isFinite)) {
    throw new Error("Invalid rotation date.");
  }

  if (
    !Number.isInteger(rule.workHours) ||
    rule.workHours < 1 ||
    rule.workHours > 48 ||
    !Number.isInteger(rule.restHours) ||
    rule.restHours < 1 ||
    rule.restHours > 720
  ) {
    throw new Error("Invalid rotation duration.");
  }

  if (last <= first) return [];

  if (last - first > 366 * DAY) {
    throw new Error("Rotation range is too large.");
  }

  const duration = rule.workHours * HOUR;
  const cycle = (rule.workHours + rule.restHours) * HOUR;

  const offset = Math.max(
    0,
    Math.floor((first - anchor - duration) / cycle),
  );

  const shifts: { startsAt: string; endsAt: string }[] = [];

  for (
    let start = anchor + offset * cycle;
    start < last;
    start += cycle
  ) {
    const end = start + duration;

    if (end > first) {
      shifts.push({
        startsAt: new Date(start).toISOString(),
        endsAt: new Date(end).toISOString(),
      });
    }
  }

  return shifts;
}