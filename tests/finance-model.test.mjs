import assert from "node:assert/strict";
import test from "node:test";
import { decimalAmount, monthRange, parseMinorUnits } from "../src/features/finance/finance-model.ts";

test("finance rounds no inputs and renders exact minor units by currency", () => {
  assert.equal(parseMinorUnits("0.01", "NGN"), 1);
  assert.equal(parseMinorUnits("9999999999.99", "GBP"), 999999999999);
  assert.equal(parseMinorUnits("10000000000.00", "USD"), null);
  assert.equal(parseMinorUnits("0.001", "NGN"), null);
  assert.equal(parseMinorUnits("100.5", "JPY"), null);
  assert.equal(parseMinorUnits("1e4", "NGN"), null);
  assert.equal(decimalAmount("9007199254740993", "USD"), "90071992547409.93");
  assert.equal(decimalAmount(-1n, "NGN"), "-0.01");
});

test("ledger months include the real last day without changing the year", () => {
  assert.deepEqual(monthRange("2024-02", "2026-12-16"), { month: "2024-02", from: "2024-02-01", through: "2024-02-29" });
  assert.deepEqual(monthRange("0000-02", "2026-12-16"), { month: "2026-12", from: "2026-12-01", through: "2026-12-31" });
  assert.equal(monthRange("0099-01", "2026-12-16").through, "0099-01-31");
});
