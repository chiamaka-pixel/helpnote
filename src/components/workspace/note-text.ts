import type { JSONContent } from "@tiptap/react";

export function textDocument(text: string): JSONContent {
  return {
    type: "doc",
    content: text.replace(/\r\n?/g, "\n").split("\n").map((line) => ({
      type: "paragraph",
      ...(line && { content: [{ type: "text", text: line }] }),
    })),
  };
}

export function appendNoteText(document: JSONContent | undefined, current: string, addition: string) {
  const before = document?.content?.length ? document.content : (current ? textDocument(current).content ?? [] : []);
  const after = textDocument(addition).content ?? [];
  return {
    text: current ? `${current}\n\n${addition}` : addition,
    document: {
      type: "doc",
      content: [...before, ...(before.length && current ? [{ type: "paragraph" }] : []), ...after],
    },
  };
}
