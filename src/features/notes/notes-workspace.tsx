"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, FileText, Pin, Plus, ScanText, Search, Trash2 } from "lucide-react";
import { Button, IconButton } from "@/components/ui/button";
import { FormLabel, Select, TextInput } from "@/components/ui/fields";
import { Dialog, DialogClose } from "@/components/ui/overlays";
import { setQuery } from "@/components/workspace/client-utils";
import { PageIntro, WorkspaceEmpty } from "@/components/workspace/shared";
import { useWorkspace, type Note } from "@/components/workspace/session";
import { projectOptionLabel, type ProjectOption } from "@/features/projects/project-model";
const NoteEditor = dynamic(() => import("./note-editor").then((module) => module.NoteEditor), {
  loading: () => <p className="ws-inline-hint" role="status">Opening note editor…</p>,
});

export function NotesWorkspace({ projects }: { projects: ProjectOption[] }) {
  const params = useSearchParams();
  const selectedId = params.get("id");
  const { notes, categoryNames: categories, createNote, updateNote, removeNote, busy, saves } = useWorkspace();
  const selected = notes.find((note) => note.id === selectedId);
  const [query, setQueryText] = useState("");
  const [category, setCategory] = useState("");
  const [sort, setSort] = useState("recent");
  const keyword = query.trim().toLowerCase();
  const filtered = notes.filter((note) => (!category || category === note.category) && `${note.title || "Untitled note"} ${note.text}`.toLowerCase().includes(keyword))
    .sort((a, b) => sort === "title" ? (a.title || "Untitled note").localeCompare(b.title || "Untitled note") : b.updatedAt - a.updatedAt);
  const pinned = filtered.filter((note) => note.pinned);
  const unpinned = filtered.filter((note) => !note.pinned);

  const newNote = async () => {
    const id = await createNote();
    if (id) setQuery({ id });
  };
  const save = selected ? saves.statuses[selected.id]?.status : undefined;

  function list(items: Note[]) {
    return <ul className="ws-rows ws-note-rows">{items.map((note) => (
      <li key={note.id}>
        <button type="button" aria-current={selected?.id === note.id ? "true" : undefined} onClick={() => setQuery({ id: note.id })}>
          {note.pinned ? <Pin size={16} aria-hidden="true" /> : <FileText size={16} aria-hidden="true" />}
          <span><strong>{note.title || "Untitled note"}</strong><small>{[note.category, note.text.trim()].filter(Boolean).join(" · ") || "Blank draft"}</small></span>
        </button>
      </li>
    ))}</ul>;
  }

  return (
    <div className="ws-page">
      <PageIntro title="My Notes" description="Capture ideas, write freely, and turn plans into checklists."
        aside={<Link className="hn-button" data-variant="outline" href={selected ? `/scanner?append=${selected.id}` : "/scanner"}><ScanText aria-hidden="true" /> Import text</Link>} />
      <div className="ws-split ws-notes-split" data-selected={Boolean(selected) || undefined}>
        <section className="ws-list-pane" aria-labelledby="notes-list-title">
          <div className="ws-pane-head"><h2 id="notes-list-title">Notes</h2><IconButton variant="outline" aria-label="Create note" loading={busy.includes("create-note")} onClick={newNote}><Plus aria-hidden="true" /></IconButton></div>
          <div className="ws-search-field"><Search size={17} aria-hidden="true" /><TextInput type="search" aria-label="Search notes" placeholder="Find a note…" value={query} onChange={(event) => setQueryText(event.target.value)} /></div>
          <div className="ws-filter-pair">
            <Select aria-label="Note category" value={category} onChange={(event) => setCategory(event.target.value)}><option value="">All categories</option>{categories.map((name) => <option key={name}>{name}</option>)}</Select>
            <Select aria-label="Sort notes" value={sort} onChange={(event) => setSort(event.target.value)}><option value="recent">Recent</option><option value="title">Name A–Z</option></Select>
          </div>
          <h3 className="ws-list-caption"><Pin size={14} aria-hidden="true" /> Pinned</h3>
          {pinned.length > 0 ? list(pinned) : <p className="ws-inline-hint">No pinned notes</p>}
          <h3 className="ws-list-caption">All notes</h3>
          {unpinned.length > 0 && list(unpinned)}
          {filtered.length === 0 && <WorkspaceEmpty icon={FileText} title={notes.length ? "No matching notes" : "No notes yet"}>{notes.length ? "Try another search or category." : "Create a draft when you’re ready to write."}</WorkspaceEmpty>}
        </section>

        <section className="ws-detail-pane ws-note-pane" aria-label="Note editor">
          {selected ? (
            <>
              <div className="ws-pane-head ws-note-meta">
                <Button className="ws-note-back" variant="ghost" onClick={() => setQuery({ id: null })}><ArrowLeft aria-hidden="true" /> Notes</Button>
                <span className="ws-session-label" data-save={save ?? "saved"} role="status">{save === "saving" ? "Saving…" : save === "error" ? "Unsaved changes" : "Saved"}</span>
                <div className="ws-inline-actions">
                  <IconButton variant="ghost" aria-label={selected.pinned ? "Unpin note" : "Pin note"} title={selected.pinned ? "Unpin note" : "Pin note"} aria-pressed={selected.pinned} onClick={() => updateNote(selected.id, { pinned: !selected.pinned })}><Pin aria-hidden="true" /></IconButton>
                  <Dialog trigger={<IconButton aria-label="Delete note" title="Delete note" disabled={saves.has(selected.id) || busy.includes(selected.id)}><Trash2 aria-hidden="true" /></IconButton>} title="Delete this note?" description="This permanently removes the note from your workspace."
                    footer={<><DialogClose asChild><Button variant="ghost">Cancel</Button></DialogClose><DialogClose asChild><Button variant="destructive" onClick={async () => { if (await removeNote(selected.id)) setQuery({ id: null }); }}>Delete note</Button></DialogClose></>} />
                </div>
              </div>
              <div className="ws-note-title">
                <FormLabel className="sr-only" htmlFor="note-title">Note title</FormLabel>
                <TextInput id="note-title" className="ws-title-input" placeholder="Untitled note" maxLength={180} value={selected.title} onChange={(event) => updateNote(selected.id, { title: event.target.value })} />
                <div className="ws-note-attributes">
                  <Select aria-label="Category for this note" value={selected.category} onChange={(event) => updateNote(selected.id, { category: event.target.value })}><option value="">No category</option>{categories.map((name) => <option key={name}>{name}</option>)}</Select>
                  <Select aria-label="Project for this note" value={selected.projectId} onChange={(event) => updateNote(selected.id, { projectId: event.target.value })}><option value="">No project</option>{projects.map((project) => <option key={project.id} value={project.id}>{projectOptionLabel(project)}</option>)}</Select>
                </div>
              </div>
              <NoteEditor key={selected.id} note={selected} onDocument={(changes) => updateNote(selected.id, changes)} />
            </>
          ) : (
            <>
              <div className="ws-pane-head"><span className="ws-pane-label"><FileText size={17} aria-hidden="true" /> Editor</span></div>
              <div className="ws-pane-empty">
                <span className="ws-large-icon"><FileText size={27} aria-hidden="true" /></span>
                <h2>{selectedId ? "Draft unavailable" : "A blank page awaits"}</h2>
                <p>{selectedId ? "This note is no longer available." : "Create a draft or choose a note to start writing."}</p>
                <Button loading={busy.includes("create-note")} onClick={newNote}><Plus aria-hidden="true" /> New note</Button>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
