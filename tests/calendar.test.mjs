import test from "node:test";
import assert from "node:assert/strict";
import { addCalendarDays, calendarDate, calendarToday, calendarZone, localShiftInstant, shiftFormValue, validateShiftZone } from "../src/features/calendar/calendar-model.ts";

test("calendar validates real date-only strings and moves across calendar boundaries", () => {
  assert.equal(calendarDate("2026-02-29"), null);
  assert.equal(calendarDate(["2026-12-16"]), null);
  assert.equal(calendarDate("2028-02-29"), "2028-02-29");
  assert.equal(addCalendarDays("2026-12-28", 6), "2027-01-03");
  assert.equal(addCalendarDays("0001-01-01", -1), null);
  assert.equal(addCalendarDays("9999-12-31", 1), null);
});

test("local date thresholds respect time zones and use a consistent default when a preference is invalid", () => {
  const instant = new Date("2026-12-16T23:45:00Z");
  assert.equal(calendarToday(instant, calendarZone("Africa/Lagos")), "2026-12-17");
  assert.equal(calendarToday(instant, calendarZone("America/New_York")), "2026-12-16");
  assert.equal(calendarZone("invalid/zone"), "Africa/Lagos");
  assert.equal(addCalendarDays("2026-03-07", 2), "2026-03-09");
});

test("one-off shifts retain local overnight times and reject DST gaps and folds", () => {
  const start = localShiftInstant("2026-12-16", "21:00", "Africa/Lagos");
  const end = localShiftInstant("2026-12-17", "06:00", "Africa/Lagos");
  assert.equal(start, "2026-12-16T20:00:00.000Z");
  assert.equal(Date.parse(end) - Date.parse(start), 9 * 3_600_000);
  assert.deepEqual(shiftFormValue(end, "Africa/Lagos"), { date: "2026-12-17", time: "06:00" });
  assert.equal(localShiftInstant("2026-12-16", "17:30", "Asia/Kolkata"), "2026-12-16T12:00:00.000Z");
  assert.throws(() => localShiftInstant("2026-03-08", "02:30", "America/New_York"), /unambiguous/);
  assert.throws(() => localShiftInstant("2026-11-01", "01:30", "America/New_York"), /unambiguous/);
  assert.equal(validateShiftZone("+05:30"), null);
});
