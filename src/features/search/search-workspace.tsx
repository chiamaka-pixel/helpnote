"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, AudioLines, CheckSquare, FileText, Folder, Search } from "lucide-react";
import { TextInput } from "@/components/ui/fields";
import { useWorkspace } from "@/components/workspace/session";
import { PageIntro, WorkspaceEmpty } from "@/components/workspace/shared";

const searchTypes = [
  { name: "All items", value: "all", icon: Search },
  { name: "Notes", value: "notes", icon: FileText },
  { name: "Tasks", value: "tasks", icon: CheckSquare },
  { name: "Projects", value: "projects", icon: Folder },
  { name: "Voice notes", value: "voice-notes", icon: AudioLines },
] as const;

export function SearchWorkspace() {
  const { savedNotes, tasks, projects, recordings } = useWorkspace();
  const [query, setQuery] = useState("");
  const [type, setType] = useState<(typeof searchTypes)[number]["value"]>("all");
  const input = useRef<HTMLInputElement>(null);
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const groups = {
    notes: savedNotes.map((note) => ({ id: note.id, title: note.title || "Untitled note", text: [note.category, note.text].filter(Boolean).join(" ") })),
    tasks: tasks.map((task) => ({ id: task.id, title: task.title, text: [task.description, task.priority].filter(Boolean).join(" · ") })),
    projects: projects.map((project) => ({ id: project.id, title: project.title, text: project.description })),
    "voice-notes": recordings.filter(({ status }) => status === "ready").map((recording) => ({ id: recording.id, title: recording.title, text: recording.savedTranscript })),
  };
  const results = terms.length ? searchTypes.flatMap((group) => {
    if (group.value === "all" || (type !== "all" && group.value !== type)) return [];
    return groups[group.value].filter(({ title, text }) => terms.every((term) => `${title} ${text}`.toLowerCase().includes(term)))
      .map((entry) => ({ ...entry, group }));
  }) : [];

  useEffect(() => {
    if (window.matchMedia("(pointer: fine)").matches) input.current?.focus();
  }, []);

  return (
    <div className="ws-page">
      <PageIntro title="Search" description="Find notes, tasks, projects, and transcripts in your workspace." />
      <div className="ws-search-field ws-search-box"><Search size={18} aria-hidden="true" /><TextInput ref={input} id="workspace-search" aria-label="Search all workspace items" type="search" value={query} placeholder="Search your workspace…" onChange={(event) => setQuery(event.target.value)} /></div>
      <div className="ws-view-filters" role="group" aria-label="Search item type">
        {searchTypes.map((item) => <button key={item.value} type="button" aria-pressed={item.value === type} onClick={() => setType(item.value)}>{item.name}</button>)}
      </div>
      <section className="ws-search-results" aria-label="Search results">
        {terms.length > 0 && <p className="ws-inline-hint" role="status">{results.length === 1 ? "1 result" : `${results.length} results`}</p>}
        {results.length ? (
          <ul className="ws-rows">{results.map(({ id, title, text, group }) => (
            <li key={`${group.value}/${id}`}><Link href={`/${group.value}?id=${id}`}><group.icon size={18} aria-hidden="true" /><span><strong>{title}</strong><small className="ws-result-meta">{group.name}{text ? ` · ${text.slice(0, 112)}` : ""}</small></span><ArrowUpRight className="ws-quick-arrow" size={17} aria-hidden="true" /></Link></li>
          ))}</ul>
        ) : <WorkspaceEmpty icon={Search} title={terms.length ? "No matching items" : "Search your workspace"}>{terms.length ? "Try a different phrase or select another item type." : "Type a name, phrase, or keyword to find something you’ve created."}</WorkspaceEmpty>}
      </section>
    </div>
  );
}
