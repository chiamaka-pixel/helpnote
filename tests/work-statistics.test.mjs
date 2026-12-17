import test from "node:test";
import assert from "node:assert/strict";
import { weeklyWorkStatistics } from "../src/features/planner/work-statistics.ts";

const from = "2026-12-14T00:00:00Z";
const through = "2026-12-21T00:00:00Z";

function shift(starts_at, ends_at) {
  return { starts_at, ends_at };
}

test("empty schedules have zero working hours", () => {
  assert.deepEqual(
    weeklyWorkStatistics([], from, through),
    { count: 0, hours: 0, averageHours: 0 },
  );
});

test("counts a full 48-hour work shift", () => {
  const result = weeklyWorkStatistics([
    shift("2026-12-15T08:00:00Z", "2026-12-17T08:00:00Z"),
  ], from, through);

  assert.equal(result.hours, 48);
  assert.equal(result.count, 1);
});

test("clips shifts crossing the beginning of the week", () => {
  const result = weeklyWorkStatistics([
    shift("2026-12-13T08:00:00Z", "2026-12-15T08:00:00Z"),
  ], from, through);

  assert.equal(result.hours, 32);
});

test("clips shifts crossing the end of the week", () => {
  const result = weeklyWorkStatistics([
    shift("2026-12-20T08:00:00Z", "2026-12-22T08:00:00Z"),
  ], from, through);

  assert.equal(result.hours, 16);
});

test("calculates averages and excludes outside shifts", () => {
  const result = weeklyWorkStatistics([
    shift("2026-12-15T08:00:00Z", "2026-12-17T08:00:00Z"),
    shift("2026-12-18T08:00:00Z", "2026-12-19T08:00:00Z"),
    shift("2026-12-21T08:00:00Z", "2026-12-22T08:00:00Z"),
  ], from, through);

  assert.deepEqual(result, {
    count: 2,
    hours: 72,
    averageHours: 36,
  });
});