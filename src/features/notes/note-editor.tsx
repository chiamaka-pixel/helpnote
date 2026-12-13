"use client";

import { EditorContent, useEditor } from "@tiptap/react";
import { StarterKit } from "@tiptap/starter-kit";
import { TaskItem, TaskList } from "@tiptap/extension-list";
import { Bold, Heading2, Italic, List, ListChecks, ListOrdered, Redo2, Undo2 } from "lucide-react";
import { IconButton } from "@/components/ui/button";
import type { Note } from "@/components/workspace/session";

type OnDocument = (changes: Pick<Note, "document" | "text">) => void;

export function NoteEditor({ note, onDocument }: { note?: Note; onDocument?: OnDocument }) {
  const editor = useEditor({
    extensions: [StarterKit, TaskList, TaskItem.configure({ nested: true })],
    content: note?.document,
    immediatelyRender: false,
    shouldRerenderOnTransaction: true,
    editable: Boolean(note),
    editorProps: { attributes: { role: "textbox", "aria-label": "Note content", "aria-multiline": "true", "aria-placeholder": "Start writing…", class: "ws-editor-content" } },
    onUpdate: ({ editor }) => onDocument?.({ document: editor.getJSON(), text: editor.getText({ blockSeparator: "\n" }) }),
  });

  const tools = [
    { label: "Bold", icon: Bold, active: editor?.isActive("bold"), run: () => editor?.chain().focus().toggleBold().run() },
    { label: "Italic", icon: Italic, active: editor?.isActive("italic"), run: () => editor?.chain().focus().toggleItalic().run() },
    { label: "Heading", icon: Heading2, active: editor?.isActive("heading", { level: 2 }), run: () => editor?.chain().focus().toggleHeading({ level: 2 }).run() },
    { label: "Bullet list", icon: List, active: editor?.isActive("bulletList"), run: () => editor?.chain().focus().toggleBulletList().run() },
    { label: "Numbered list", icon: ListOrdered, active: editor?.isActive("orderedList"), run: () => editor?.chain().focus().toggleOrderedList().run() },
    { label: "Checklist", icon: ListChecks, active: editor?.isActive("taskList"), run: () => editor?.chain().focus().toggleTaskList().run() },
    { label: "Undo", icon: Undo2, disabled: !editor?.can().undo(), run: () => editor?.chain().focus().undo().run() },
    { label: "Redo", icon: Redo2, disabled: !editor?.can().redo(), run: () => editor?.chain().focus().redo().run() },
  ];

  return (
    <>
      <div className="ws-editor-tools" role="group" aria-label="Note formatting">
        {tools.map(({ label, icon: Icon, active, disabled, run }) => (
          <IconButton key={label} aria-label={label} aria-pressed={active} title={label} disabled={!editor || !note || disabled} onClick={run}><Icon aria-hidden="true" /></IconButton>
        ))}
      </div>
      {note && (
        <div className="ws-editor-surface">
          {editor?.isEmpty && <span className="ws-editor-placeholder" aria-hidden="true">Start writing…</span>}
          <EditorContent editor={editor} />
        </div>
      )}
    </>
  );
}
