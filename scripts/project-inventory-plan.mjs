import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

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
  const normalize = (title) => title.trim().toLowerCase();
  return inventory.map(({ inventory_key, title }) => {
    const base = { inventory_key, title };
    const keyed = snapshot.filter((row) => row.inventory_key === inventory_key);
    if (keyed.length === 1) return { ...base, action: "skip", id: keyed[0].id, reason: "Already claimed; retain current title and metadata." };
    const matches = snapshot.filter((row) => normalize(row.title) === normalize(title));
    if (keyed.length > 1 || matches.length > 1 || matches.some((row) => row.inventory_key)) {
      return { ...base, action: "conflict", candidates: [...new Set([...keyed, ...matches].map((row) => row.id))] };
    }
    if (matches.length === 1) return { ...base, action: "link", id: matches[0].id, reason: "Proposed key update only; requires explicit approval." };
    return { ...base, action: "create", reason: "Original title only. Unverified fields remain unset." };
  });
}

if (process.argv[1] && fileURLToPath(import.meta.url).toLowerCase() === process.argv[1].toLowerCase()) {
  const input = process.argv[2];
  if (!input || process.argv.length !== 3) throw new Error("Usage: node scripts/project-inventory-plan.mjs OWNER_SNAPSHOT.json");
  const catalog = inventoryFromMarkdown(readFileSync(new URL("../docs/v2/PROJECT_INVENTORY.md", import.meta.url), "utf8"));
  const rows = makeInventoryPlan(catalog, JSON.parse(readFileSync(input, "utf8")));
  const counts = Object.fromEntries(["create","link","skip","conflict"].map((action) => [action, rows.filter((row) => row.action === action).length]));
  console.log(JSON.stringify({ mode: "dry-run", counts, rows }, null, 2));
}
