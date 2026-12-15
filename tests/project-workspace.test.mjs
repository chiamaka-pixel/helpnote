import assert from "node:assert/strict";
import test from "node:test";
import { progressLabel, workspacePage } from "../src/features/projects/workspace-model.ts";
import { csvCell, markdownText } from "../src/features/projects/project-export-model.ts";
import { githubRepository, validEstimate } from "../src/features/projects/entry-model.ts";
import { inventoryFromMarkdown, makeInventoryPlan, makePortfolioPlan } from "../scripts/project-inventory-plan.mjs";
import { existsSync, readFileSync, readdirSync } from "node:fs";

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

test("portfolio matches aliases conservatively and keeps enrichment separate from identity claims", () => {
  const catalog = inventoryFromMarkdown(readFileSync(new URL("../docs/v2/PROJECT_INVENTORY.md", import.meta.url), "utf8"));
  const manifest = JSON.parse(readFileSync(new URL("../docs/v2/portfolio/IMPORT_MANIFEST.json", import.meta.url), "utf8"));
  const original = "CareBridge — Healthcare Referral Management System";
  const id = "caaa0000-0000-4000-8000-000000000005";
  const existing = { id, title: original, project_type: "freelance", industry: null, description_present: true };
  const conflict = makePortfolioPlan(catalog, [existing], manifest).find((row) => row.inventory_key === "P09");
  assert.equal(conflict.action, "conflict");
  assert.deepEqual(conflict.candidates, [id]);
  const claimed = Object.freeze({ ...existing, inventory_key: "P09" });
  const snapshot = Object.freeze([claimed]);
  const plan = makePortfolioPlan(catalog, snapshot, manifest);
  const careBridge = plan.find((row) => row.inventory_key === "P09");
  assert.equal(careBridge.action, "skip");
  assert.equal(careBridge.id, id);
  assert.equal(careBridge.proposals.approval_required, true);
  assert.equal(careBridge.proposals.metadata.project_type.comparison, "preserve_existing");
  assert.equal(careBridge.proposals.metadata.industry.comparison, "empty");
  assert.equal(careBridge.proposals.description, "preserve_existing");
  assert.equal(claimed.title, original);
  assert.deepEqual(makePortfolioPlan(catalog, snapshot, manifest), plan);
  const birthday = plan.find((row) => row.inventory_key === "P08");
  assert.deepEqual(birthday.proposals.repositories.confirmed, ["https://github.com/chiamaka-pixel/birthday-wishlist"]);
  assert.deepEqual(birthday.proposals.repositories.review, ["https://github.com/chiamaka-pixel/goodysleek-birthday-wishlist"]);
  const competing = { id: "caaa0000-0000-4000-8000-000000000006", title: "CareBridge" };
  assert.equal(makeInventoryPlan(catalog, [claimed, competing]).find((row) => row.inventory_key === "P09").action, "conflict");
  assert.throws(() => makeInventoryPlan(catalog, [existing, claimed]), /each project ID only once/);
});

test("portfolio manifest retains the approved titles, key order and six real documents per project", () => {
  const inventory = inventoryFromMarkdown(readFileSync(new URL("../docs/v2/PROJECT_INVENTORY.md", import.meta.url), "utf8"));
  const manifest = JSON.parse(readFileSync(new URL("../docs/v2/portfolio/IMPORT_MANIFEST.json", import.meta.url), "utf8"));
  assert.deepEqual(inventory.map(({ title }) => title), [
    "Professional Developer Portfolio", "HelpNote", "Hotel Booking Marketplace", "Tech Creator Studio", "SchoolHub",
    "DispatchPro", "Kora & Thread", "Birthday Wishlist", "CareBridge", "StockSure", "HMOTrack", "QueueLess", "MedLink",
    "NurseLife Simulator", "Front Desk Manager", "Healthcare Management Portal", "PayFlow", "Gadget E-commerce Platform",
    "TradeWise", "Music Streaming Platform", "SkillRoute", "Julia & Kenneth", "BetSense", "Car E-commerce Website",
    "Employee Appraisal Management System",
  ]);
  assert.deepEqual(manifest.map(({ inventory_key }) => inventory_key), inventory.map(({ inventory_key }) => inventory_key));
  const projects = new URL("../docs/v2/portfolio/projects/", import.meta.url);
  assert.equal(readdirSync(projects).length, 25);
  for (const [index, { documentation, milestones, metadata }] of manifest.entries()) {
    assert.equal(new Set(documentation).size, 6);
    assert.ok(milestones.length > 1 && milestones.every((title) => title.length <= 120));
    assert.match(metadata.project_type, /^(personal|software_product|learning)$/);
    for (const file of documentation) {
      const url = new URL("../" + file, import.meta.url);
      assert.ok(existsSync(url));
      assert.ok(readFileSync(url, "utf8").startsWith("# " + inventory[index].title + " · "));
    }
  }
});
