import assert from "node:assert/strict";
import { test } from "node:test";
import { checklistDocument } from "../src/features/personal-notes/personal-note-model.ts";

test("a shopping list uses the canonical Notes checklist document", () => {
  const document = checklistDocument(["Bread", "Apples"]);
  const [list] = document.content;
  assert.equal(document.type, "doc");
  assert.equal(list.type, "taskList");
  assert.deepEqual(list.content.map((item) => [item.type, item.attrs.checked, item.content[0].content[0].text]), [
    ["taskItem", false, "Bread"],
    ["taskItem", false, "Apples"],
  ]);
  const blank = checklistDocument([]);
  assert.deepEqual(blank.content[0].content[0].content, [{ type: "paragraph" }]);
});
