import { addCalendarDays } from "@/features/calendar/calendar-model";

export const habitSchedules = {
  daily: { label: "Every day", days: [1, 2, 3, 4, 5, 6, 7] },
  weekdays: { label: "Monday to Friday", days: [1, 2, 3, 4, 5] },
  weekends: { label: "Saturday and Sunday", days: [6, 7] },
  monday: { label: "Monday", days: [1] },
  tuesday: { label: "Tuesday", days: [2] },
  wednesday: { label: "Wednesday", days: [3] },
  thursday: { label: "Thursday", days: [4] },
  friday: { label: "Friday", days: [5] },
  saturday: { label: "Saturday", days: [6] },
  sunday: { label: "Sunday", days: [7] },
} as const;

export type HabitOutcome = "done" | "skipped";
export const habitHistoryDays = 90;

export function isHabitDay(day: string, start: string, weekdays: readonly number[]) {
  return day >= start && weekdays.includes(new Date(day).getUTCDay() || 7);
}

export function habitOutcome(day: string, today: string, start: string, weekdays: readonly number[], marks: ReadonlyMap<string, HabitOutcome>) {
  if (!isHabitDay(day, start, weekdays)) return "Not scheduled";
  const mark = marks.get(day);
  if (mark) return mark === "done" ? "Done" : "Skipped";
  return day < today ? "Missed" : day === today ? "Due" : "Upcoming";
}

export function habitStreak(today: string, start: string, weekdays: readonly number[], marks: ReadonlyMap<string, HabitOutcome>) {
  let completed = 0;
  for (let offset = 0; offset < habitHistoryDays; offset++) {
    const day = addCalendarDays(today, -offset);
    if (!day || day < start) return completed;
    if (!isHabitDay(day, start, weekdays)) continue;
    const mark = marks.get(day);
    if (mark === "done") completed++;
    else if (day !== today || mark === "skipped") return completed;
  }
  return completed;
}
