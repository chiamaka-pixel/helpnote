import type { JSONContent } from "@tiptap/react";

export type PersonalNoteKind = "journal" | "shopping_list";

export function checklistDocument(items: string[]): JSONContent {
  return {
    type: "doc",
    content: [{
      type: "taskList",
      content: (items.length ? items : [""]).map((item) => ({
        type: "taskItem",
        attrs: { checked: false },
        content: [{ type: "paragraph", ...(item && { content: [{ type: "text", text: item }] }) }],
      })),
    }],
  };
}
