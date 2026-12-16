export type ScheduledShift = {
  starts_at: string;
  ends_at: string;
};

export function weeklyWorkStatistics(
  shifts: ScheduledShift[],
  from: string,
  through: string,
) {
  const start = Date.parse(from);
  const end = Date.parse(through);

  if (!Number.isFinite(start) ||
      !Number.isFinite(end) ||
      end <= start) {
    throw new Error("Invalid reporting period.");
  }

  let milliseconds = 0;
  let count = 0;

  for (const shift of shifts) {
    const shiftStart = Date.parse(shift.starts_at);
    const shiftEnd = Date.parse(shift.ends_at);

    if (!Number.isFinite(shiftStart) ||
        !Number.isFinite(shiftEnd) ||
        shiftEnd <= shiftStart) {
      throw new Error("Invalid saved shift.");
    }

    const overlap = Math.max(
      0,
      Math.min(end, shiftEnd) -
      Math.max(start, shiftStart),
    );

    if (overlap > 0) {
      milliseconds += overlap;
      count++;
    }
  }

  const hours = milliseconds / 3600000;

  return {
    count,
    hours,
    averageHours: count ? hours / count : 0,
  };
}