"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { FilePlus2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormLabel, Select, TextInput } from "@/components/ui/fields";
import { Alert } from "@/components/ui/feedback";
import { textDocument } from "@/components/workspace/note-text";
import { useWorkspace } from "@/components/workspace/session";
import { projectOptionLabel, type ProjectOption } from "@/features/projects/project-model";

export function SaveScan({ text, sourceName, locked, projects }: { text: string; sourceName: string; locked: boolean; projects: ProjectOption[] }) {
  const { notes, categoryNames, createNote, appendToNote, saves } = useWorkspace();
  const target = useSearchParams().get("append") ?? "";
  const intended = notes.some(({ id }) => id === target) ? target : "";
  const [mode, setMode] = useState(intended ? "append" : "create");
  const [noteId, setNoteId] = useState(intended);
  const [title, setTitle] = useState<string>();
  const [category, setCategory] = useState<string>();
  const [project, setProject] = useState<string>();
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ id?: string; error?: string; content?: string }>({});
  const operation = useRef<{ signature: string; token: string } | null>(null);
  const writing = useRef(false);
  const append = mode === "append";
  const categoryValue = category ?? (append ? "__keep" : "");
  const projectValue = project ?? (append ? "__keep" : "");
  const defaultTitle = Array.from(sourceName.replace(/\.[^.]+$/, "") || "Scanned document").slice(0, 180).join("");
  const noteTitle = title ?? defaultTitle;
  const targetNote = notes.find(({ id }) => id === noteId);
  const blocked = Boolean(targetNote && saves.statuses[noteId] && saves.statuses[noteId].status !== "saved");
  const content = text.replace(/\r\n?/g, "\n").trim();
  const savedId = notice.content === content ? notice.id : undefined;

  async function save() {
    if (writing.current || locked || savedId || !content || (append && (!targetNote || blocked)) || (!append && !noteTitle.trim())) return;
    writing.current = true;
    setSaving(true);
    setNotice({});
    try {
      if (append) {
        const signature = JSON.stringify([noteId, content, categoryValue, projectValue]);
        if (operation.current?.signature !== signature) operation.current = { signature, token: crypto.randomUUID() };
        const status = await appendToNote(noteId, content, {
          ...(categoryValue !== "__keep" && { category: categoryValue }),
          ...(projectValue !== "__keep" && { projectId: projectValue }),
        }, operation.current.token);
        if (status === "saved") {
          operation.current = null;
          setNotice({ id: noteId, content });
        } else if (status === "conflict") {
          setNotice({ error: "The note changed in another session. Copy or download your text before reloading, then append to the latest version." });
        } else {
          setNotice({ error: "Could not append the text. Finish any pending changes to the note, then try again." });
        }
      } else {
        const id = await createNote(projectValue, { title: noteTitle.trim(), document: textDocument(content), text: content }, categoryValue);
        setNotice(id ? { id, content } : { error: "Could not create a note. Your edited text is still here." });
      }
    } finally {
      writing.current = false;
      setSaving(false);
    }
  }

  return (
    <form className="scan-save" onSubmit={(event) => { event.preventDefault(); void save(); }} onChange={() => setNotice({})}>
      <h3>Save to My Notes</h3>
      <fieldset disabled={locked || saving}>
        <legend className="sr-only">Note destination</legend>
        <div className="scan-form-fields">
          <div><FormLabel htmlFor="scan-save-mode">Save as</FormLabel>
            <Select id="scan-save-mode" value={mode} onChange={(event) => { setMode(event.target.value); setCategory(undefined); setProject(undefined); }}>
              <option value="create">New note</option><option value="append">Append to an existing note</option>
            </Select></div>
          <div>{append ? <>
            <FormLabel htmlFor="scan-note-target">Existing note</FormLabel>
            <Select id="scan-note-target" value={targetNote ? noteId : ""} onChange={(event) => setNoteId(event.target.value)} required>
              <option value="">Choose a note</option>
              {notes.map(({ id, title }) => <option key={id} value={id}>{title || "Untitled note"}</option>)}
            </Select>
          </> : <>
            <FormLabel htmlFor="scan-note-title">Note title</FormLabel>
            <TextInput id="scan-note-title" value={noteTitle} onChange={(event) => setTitle(event.target.value)} maxLength={180} required />
          </>}</div>
          <div><FormLabel htmlFor="scan-category">Category</FormLabel>
            <Select id="scan-category" value={categoryValue} onChange={(event) => setCategory(event.target.value)}>
              {append && <option value="__keep">Keep current category</option>}
              <option value="">No category</option>
              {categoryNames.map((name) => <option key={name}>{name}</option>)}
            </Select></div>
          <div><FormLabel htmlFor="scan-project">Project</FormLabel>
            <Select id="scan-project" value={projectValue} onChange={(event) => setProject(event.target.value)}>
              {append && <option value="__keep">Keep current project</option>}
              <option value="">No project</option>
              {projects.map((item) => <option key={item.id} value={item.id}>{projectOptionLabel(item)}</option>)}
            </Select></div>
        </div>
        {append && <p>Text is added at the end. Existing content and formatting are preserved.</p>}
        {blocked && append && <p>This note has pending edits. Finish saving them before appending.</p>}
        <Button type="submit" disabled={!content || (append && (!targetNote || blocked)) || Boolean(savedId)}>
          <FilePlus2 aria-hidden="true" />{append ? "Append text" : "Create note"}
        </Button>
      </fieldset>
      {saving && <p role="status">Saving text…</p>}
      {notice.error && <Alert title={notice.error} tone="error" />}
      {savedId && <p role="status">Text saved. <Link href={`/notes?id=${savedId}`}>Open note</Link></p>}
    </form>
  );
}
