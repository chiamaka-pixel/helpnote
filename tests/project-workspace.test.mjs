import assert from "node:assert/strict";
import test from "node:test";
import { progressLabel, workspacePage } from "../src/features/projects/workspace-model.ts";

test("milestone progress uses eligible counts, including zero and uneven fractions", () => {
  assert.equal(progressLabel(0, 0), "Not measured");
  assert.equal(progressLabel(0, 4), "0 of 4 milestones complete (0%)");
  assert.equal(progressLabel(2, 3), "2 of 3 milestones complete (67%)");
  assert.equal(progressLabel(3, 3), "3 of 3 milestones complete (100%)");
  assert.equal(workspacePage("2"), 2);
  assert.equal(workspacePage("-1"), 1);
});
