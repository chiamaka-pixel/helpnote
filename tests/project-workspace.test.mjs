import assert from "node:assert/strict";
import test from "node:test";
import { progressLabel, workspacePage } from "../src/features/projects/workspace-model.ts";
import { csvCell, markdownText } from "../src/features/projects/project-export-model.ts";
import { githubRepository, validEstimate } from "../src/features/projects/entry-model.ts";
import { inventoryFromMarkdown, makeInventoryPlan } from "../scripts/project-inventory-plan.mjs";
import { readFileSync } from "node:fs";

test("milestone progress uses eligible counts, including zero and uneven fractions", () => {
  assert.equal(progressLabel(0, 0), "Not measured");
  assert.equal(progressLabel(0, 4), "0 of 4 milestones complete (0%)");
  assert.equal(progressLabel(2, 3), "2 of 3 milestones complete (67%)");
  assert.equal(progressLabel(3, 3), "3 of 3 milestones complete (100%)");
  assert.equal(workspacePage("2"), 2);
  assert.equal(workspacePage("-1"), 1);
});

test("manual repository metadata normalizes exact GitHub links and estimates are decimals", () => {
  assert.deepEqual(githubRepository("https://github.com/example/code.git"), { url: "https://github.com/example/code", owner: "example" });
  assert.equal(githubRepository("https://github.com.example.org/x/y"), null);
  assert.equal(githubRepository("https://secret@github.com/x/y"), null);
  assert.equal(validEstimate("2.50"), true);
  assert.equal(validEstimate("-2"), false);
  assert.equal(validEstimate("1.234"), false);
});

test("export text neutralizes CSV formulas and escapes Markdown syntax", () => {
  assert.equal(csvCell(" =A1"), '"\' =A1"');
  assert.equal(csvCell('a"b'), '"a""b"');
  assert.equal(markdownText("#intro"), "\\#intro");
});

test("inventory dry run keeps original names and classifies matches without applying them", () => {
  const catalog = inventoryFromMarkdown(readFileSync(new URL("../docs/v2/PROJECT_INVENTORY.md", import.meta.url), "utf8"));
  const snapshot = [
    { id: "caaa0000-0000-4000-8000-000000000001", title: catalog[0].title.toLowerCase() },
    { id: "caaa0000-0000-4000-8000-000000000002", title: catalog[1].title },
    { id: "caaa0000-0000-4000-8000-000000000003", title: catalog[1].title },
    { id: "caaa0000-0000-4000-8000-000000000004", title: "Owner-edited title", inventory_key: catalog[2].inventory_key },
  ];
  const plan = makeInventoryPlan(catalog, snapshot);
  assert.deepEqual(plan.slice(0, 4).map(({ action }) => action), ["link", "conflict", "skip", "create"]);
  assert.deepEqual(plan.map(({ title }) => title), catalog.map(({ title }) => title));
});
