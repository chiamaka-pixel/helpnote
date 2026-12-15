import assert from "node:assert/strict";
import test from "node:test";
import {
  legacyProjectStatus, projectListHref, projectSearchQuery, readProjectFields, readProjectFilters,
} from "../src/features/projects/project-model.ts";

function form(fields) {
  const result = new FormData();
  for (const [key, value] of Object.entries(fields)) result.set(key, value);
  return result;
}

test("old projects can retain unknown metadata and new fields validate separately", () => {
  const bare = readProjectFields(form({ title: "  Community Archive  " }));
  assert.equal(bare.values.title, "Community Archive");
  assert.equal(bare.values.project_type, null);
  assert.equal(bare.values.commercial_status, null);
  const data = readProjectFields(form({
    title: "Album", project_type: "personal", development_status: "deployed", commercial_status: "concept", priority: "High",
  }));
  assert.equal(data.values.commercial_status, "concept");
  assert.equal(legacyProjectStatus(data.values.development_status), "Completed");
  assert.equal(legacyProjectStatus("paused"), "On hold");
});

test("rejects invalid names, vocabulary and dates", () => {
  for (const invalid of [
    { title: " " }, { title: "x".repeat(121) }, { title: "Test", industry: "x".repeat(121) },
    { title: "Test", project_type: "toString" }, { title: "Test", development_status: "archived" },
    { title: "Test", commercial_status: "deployed" }, { title: "Test", priority: "Other" },
    { title: "Test", start_date: "2026-02-29" }, { title: "Test", start_date: "0000-01-01" },
    { title: "Test", start_date: "2026-03-01", target_date: "2026-02-28" },
  ]) assert.ok(readProjectFields(form(invalid)).error);
  assert.ok(readProjectFields(form({ title: "Test", start_date: "2028-02-29", target_date: "2028-02-29" })).values);
});

test("normalizes filters, preserves them across pages, and treats search syntax as text", () => {
  const filters = readProjectFilters({ q: " café & archive ", project_type: "personal", priority: "High", view: "archived", sort: "target", page: "3" });
  assert.equal(filters.page, 3);
  assert.equal(projectListHref(filters, 4), "/projects?q=caf%C3%A9+%26+archive&project_type=personal&priority=High&sort=target&view=archived&page=4");
  assert.equal(readProjectFilters({ page: "-2", priority: "constructor", q: ["a", "b"] }).page, 1);
  assert.equal(projectSearchQuery(" cafe:*! | démo "), "cafe:* & démo:*");
  assert.equal(projectSearchQuery("!!"), "");
  assert.equal(projectSearchQuery("x ".repeat(50)).split(" & ").length, 12);
});
