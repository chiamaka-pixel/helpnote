import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const legacyTitles = {
  P09: "CareBridge — Healthcare Referral Management System",
  P10: "StockSure — Pharmacy Inventory Management System",
};

const normalize = (value) => value.trim().toLowerCase();

export function inventoryFromMarkdown(markdown) {
  const records = [...markdown.matchAll(/^\| (P\d\d) \| (.*?) \|/gm)].map((match) => ({ inventory_key: match[1], title: match[2] }));
  if (records.length !== 25 || new Set(records.map(({ inventory_key }) => inventory_key)).size !== 25 ||
    records.some(({ title }) => /abyss/i.test(title))) throw new Error("Approved inventory table does not contain the expected 25 unique keys.");
  return records;
}

export function makeInventoryPlan(inventory, snapshot) {
  if (!Array.isArray(snapshot) || snapshot.some((row) => !row || typeof row.title !== "string" ||
      typeof row.id !== "string" || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(row.id))) {
    throw new Error("Provide a JSON array of existing project IDs, titles and optional inventory keys.");
  }
  if (new Set(snapshot.map(({ id }) => id.toLowerCase())).size !== snapshot.length) {
    throw new Error("The snapshot must contain each project ID only once.");
  }
  return inventory.map(({ inventory_key, title }) => {
    const base = { inventory_key, title };
    const previousTitle = normalize(legacyTitles[inventory_key] ?? title);
    const candidates = snapshot.filter((row) => row.inventory_key === inventory_key ||
      [normalize(title), previousTitle].includes(normalize(row.title)));

    if (candidates.length > 1) {
      return { ...base, action: "conflict", candidates: candidates.map(({ id }) => id), reason: "Multiple matching keys or titles." };
    }
    const match = candidates[0];
    if (match?.inventory_key === inventory_key) return { ...base, action: "skip", id: match.id, reason: "Already claimed. Retain current title and metadata." };
    if (match?.inventory_key) return { ...base, action: "conflict", candidates: [match.id], reason: "This title is claimed by another key." };
    if (match && normalize(match.title) !== normalize(title)) {
      return { ...base, action: "conflict", candidates: [match.id], reason: "Earlier approved title. Confirm identity before linking and preserve the stored title." };
    }
    if (match) return { ...base, action: "link", id: match.id, reason: "Proposed key update only. Requires explicit approval." };
    return { ...base, action: "create", reason: "Original title only. Unverified fields remain unset." };
  });
}

export function makePortfolioPlan(inventory, snapshot, manifest) {
  const plan = makeInventoryPlan(inventory, snapshot);
  if (manifest.length !== inventory.length || plan.some(({ inventory_key }, index) => manifest[index]?.inventory_key !== inventory_key)) {
    throw new Error("The portfolio manifest must use the approved key order.");
  }
  const byId = new Map(snapshot.map((row) => [row.id, row]));
  return plan.map((row, index) => {
    const { metadata, documentation, repositories, milestones, status_evidence, decisions } = manifest[index];
    const existing = byId.get(row.id);
    const fields = Object.fromEntries(["project_type", "industry"].map((field) => {
      const proposed = metadata[field];
      const observed = existing?.[field];
      let comparison = "not_observed";
      if (observed === null || typeof observed === "string" && !observed.trim()) comparison = "empty";
      if (typeof observed === "string" && observed.trim()) {
        comparison = normalize(observed) === normalize(proposed) ? "matches" : "preserve_existing";
      }
      return [field, { proposed, comparison }];
    }));
    return {
      ...row,
      proposals: {
        approval_required: true,
        metadata: fields,
        description: typeof existing?.description_present === "boolean"
          ? existing.description_present ? "preserve_existing" : "empty"
          : "not_observed",
        documentation,
        repositories,
        milestones,
        status_evidence,
      },
      decisions: row.action === "conflict" ? ["Resolve the matching conflict before importing.", ...decisions] : decisions,
    };
  });
}

if (process.argv[1] && fileURLToPath(import.meta.url).toLowerCase() === process.argv[1].toLowerCase()) {
  const [, , input, option, ...extra] = process.argv;
  if (!input || (option && option !== "--portfolio") || extra.length) {
    throw new Error("Usage: node scripts/project-inventory-plan.mjs OWNER_SNAPSHOT.json [--portfolio]");
  }
  const catalog = inventoryFromMarkdown(readFileSync(new URL("../docs/v2/PROJECT_INVENTORY.md", import.meta.url), "utf8"));
  const snapshot = JSON.parse(readFileSync(input, "utf8").replace(/^\uFEFF/, ""));
  const rows = option === "--portfolio"
    ? makePortfolioPlan(catalog, snapshot, JSON.parse(readFileSync(new URL("../docs/v2/portfolio/IMPORT_MANIFEST.json", import.meta.url), "utf8")))
    : makeInventoryPlan(catalog, snapshot);
  const counts = Object.fromEntries(["create","link","skip","conflict"].map((action) => [action, rows.filter((row) => row.action === action).length]));
  console.log(JSON.stringify({ mode: "dry-run", counts, rows }, null, 2));
}
