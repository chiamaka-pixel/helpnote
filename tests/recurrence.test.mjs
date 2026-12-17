import test from "node:test";
import assert from "node:assert/strict";

import {
  recurringDates,
  rotationOccurrences,
} from "../src/features/recurrence/recurrence-model.ts";

test("daily recurrence respects its starting date", () => {
  assert.deepEqual(
    recurringDates(
      {
        startsOn: "2026-12-16",
        frequency: "daily",
        interval: 1,
      },
      "2026-12-14",
      "2026-12-19",
    ),
    [
      "2026-12-16",
      "2026-12-17",
      "2026-12-18",
      "2026-12-19",
    ],
  );
});

test("custom daily intervals work", () => {
  assert.deepEqual(
    recurringDates(
      {
        startsOn: "2026-12-16",
        frequency: "daily",
        interval: 3,
      },
      "2026-12-16",
      "2026-12-25",
    ),
    [
      "2026-12-16",
      "2026-12-19",
      "2026-12-22",
      "2026-12-25",
    ],
  );
});

test("weekly recurrence crosses year boundaries", () => {
  assert.deepEqual(
    recurringDates(
      {
        startsOn: "2026-12-23",
        frequency: "weekly",
        interval: 1,
      },
      "2026-12-23",
      "2027-01-06",
    ),
    ["2026-12-23", "2026-12-30", "2027-01-06"],
  );
});

test("monthly recurrence preserves the original day", () => {
  assert.deepEqual(
    recurringDates(
      {
        startsOn: "2027-01-31",
        frequency: "monthly",
        interval: 1,
      },
      "2027-01-01",
      "2027-04-30",
    ),
    [
      "2027-01-31",
      "2027-02-28",
      "2027-03-31",
      "2027-04-30",
    ],
  );
});

test("monthly recurrence handles leap years", () => {
  assert.deepEqual(
    recurringDates(
      {
        startsOn: "2028-01-31",
        frequency: "monthly",
        interval: 1,
      },
      "2028-02-01",
      "2028-02-29",
    ),
    ["2028-02-29"],
  );
});

test("recurrence stops at its configured end date", () => {
  assert.deepEqual(
    recurringDates(
      {
        startsOn: "2026-12-16",
        frequency: "daily",
        interval: 1,
        endsOn: "2026-12-18",
      },
      "2026-12-16",
      "2026-12-31",
    ),
    ["2026-12-16", "2026-12-17", "2026-12-18"],
  );
});

test("48-hour work and 96-hour rest rotation", () => {
  const shifts = rotationOccurrences(
    {
      startsAt: "2026-12-16T07:00:00Z",
      workHours: 48,
      restHours: 96,
    },
    "2026-12-16T00:00:00Z",
    "2026-12-29T00:00:00Z",
  );

  assert.deepEqual(
    shifts.map((shift) => shift.startsAt),
    [
      "2026-12-16T07:00:00.000Z",
      "2026-12-22T07:00:00.000Z",
      "2026-12-28T07:00:00.000Z",
    ],
  );

  assert.equal(
    shifts[0].endsAt,
    "2026-12-18T07:00:00.000Z",
  );
});

test("48-hour work and 48-hour rest rotation", () => {
  const shifts = rotationOccurrences(
    {
      startsAt: "2026-12-16T07:00:00Z",
      workHours: 48,
      restHours: 48,
    },
    "2026-12-16T00:00:00Z",
    "2026-12-25T00:00:00Z",
  );

  assert.deepEqual(
    shifts.map((shift) => shift.startsAt),
    [
      "2026-12-16T07:00:00.000Z",
      "2026-12-20T07:00:00.000Z",
      "2026-12-24T07:00:00.000Z",
    ],
  );
});

test("rotation includes shifts already in progress", () => {
  const shifts = rotationOccurrences(
    {
      startsAt: "2026-12-16T07:00:00Z",
      workHours: 48,
      restHours: 96,
    },
    "2026-12-17T00:00:00Z",
    "2026-12-18T00:00:00Z",
  );

  assert.equal(shifts.length, 1);
  assert.equal(
    shifts[0].startsAt,
    "2026-12-16T07:00:00.000Z",
  );
});

test("invalid recurrence rules are rejected", () => {
  assert.throws(() =>
    recurringDates(
      {
        startsOn: "2026-12-16",
        frequency: "daily",
        interval: 0,
      },
      "2026-12-16",
      "2026-12-31",
    ),
  );

  assert.throws(() =>
    recurringDates(
      {
        startsOn: "2026-02-30",
        frequency: "daily",
        interval: 1,
      },
      "2026-03-01",
      "2026-03-31",
    ),
  );
});