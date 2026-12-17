import "server-only";

import {
  calendarSession,
  calendarTimeZone,
  loadCalendar,
} from "@/features/calendar/calendar-data";

import {
  calendarToday,
} from "@/features/calendar/calendar-model";

import {
  habitOutcome,
  type HabitOutcome,
} from "@/features/personal/habit-model";

import {
  decimalAmount,
  monthRange,
} from "@/features/finance/finance-model";

export async function loadPersonalDashboard() {
  const session = await calendarSession();

  if (!session) return null;

  const { client, owner } = session;
  const zone = await calendarTimeZone(session);
  const today = calendarToday(new Date(), zone);
  const range = monthRange(undefined, today);

  const [calendar, habits, marks, finance] = await Promise.all([
    loadCalendar(session, today).catch(() => null),

    client.from("personal_habits")
      .select("id,title,starts_on,weekdays")
      .eq("user_id", owner)
      .is("archived_at", null)
      .order("title")
      .limit(100),

    client.from("personal_habit_days")
      .select("habit_id,day,outcome")
      .eq("user_id", owner)
      .eq("day", today),

    client.rpc("finance_month_totals", {
      p_scope: "personal",
      p_from: range.from,
      p_through: range.through,
    }),
  ]);

  return {
    today,
    zone,

    events: calendar
      ? calendar.entries.filter(
          (entry) => entry.event_date === today
        )
      : null,

    linkedDatesToday:calendar?.sharedDates?.filter(item=>item.day===today)??(calendar?.sharedDates===null||!calendar?null:[]),

    shifts: calendar?.shifts
      ? calendar.shifts.filter(
          (shift) =>
            shift.starts_on <= today &&
            shift.ends_on >= today
        )
      : null,

    habits: habits.error || marks.error
      ? null
      : (habits.data ?? []).map((habit) => {
          const history = new Map<string, HabitOutcome>();

          for (const mark of marks.data ?? []) {
            if (mark.habit_id === habit.id) {
              history.set(mark.day, mark.outcome);
            }
          }

          return {
            id: habit.id,
            title: habit.title,
            outcome: habitOutcome(
              today,
              today,
              habit.starts_on,
              habit.weekdays,
              history
            ),
          };
        }),

    finance: finance.error
      ? null
      : (finance.data ?? []).map((entry) => ({
          currency: entry.currency,
          income: decimalAmount(
            entry.income_minor,
            entry.currency
          ),
          expenses: decimalAmount(
            entry.expense_minor,
            entry.currency
          ),
          net: decimalAmount(
            BigInt(entry.income_minor) -
              BigInt(entry.expense_minor),
            entry.currency
          ),
        })),
  };
}

export type PersonalDashboardData =
  Awaited<ReturnType<typeof loadPersonalDashboard>>;