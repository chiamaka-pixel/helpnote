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

function highlight(text: string, pattern: RegExp) {
  return text.split(pattern).map((part, index) => index % 2
    ? <mark key={index}>{part}</mark> : part);
}

function excerpt(text: string, pattern: RegExp) {
  const start = Math.max(0, text.search(pattern) - 35);
  const end = start + 145;
  return `${start ? "…" : ""}${text.slice(start, end)}${text.length > end ? "…" : ""}`;
}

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
  const pattern = terms.length ? new RegExp("(" + [...new Set(terms)].sort((a, b) => b.length - a.length)
    .map((term) => term.replace(/[^a-z0-9]/gi, "\\$&")).join("|") + ")", "gi") : null;
  const results = pattern ? searchTypes.flatMap((group) => {
    if (group.value === "all" || (type !== "all" && group.value !== type)) return [];
    const entries = groups[group.value].filter(({ title, text }) => terms.every((term) => `${title} ${text}`.toLowerCase().includes(term)));
    return entries.length ? [{ entries, group }] : [];
  }) : [];
  const count = results.reduce((total, result) => total + result.entries.length, 0);

  useEffect(() => {
    if (window.matchMedia("(pointer: fine)").matches) input.current?.focus();
  }, []);

  return (
    <div className="ws-page ws-search-page">
      <PageIntro title="Search" description="Find notes, tasks, projects, and transcripts in your workspace." />
      <div className="ws-search-field ws-search-box"><Search size={18} aria-hidden="true" /><TextInput ref={input} id="workspace-search" aria-label="Search all workspace items" type="search" value={query} placeholder="Search your workspace…" onChange={(event) => setQuery(event.target.value)} /></div>
      <div className="ws-view-filters" role="group" aria-label="Search item type">
        {searchTypes.map((item) => <button key={item.value} type="button" aria-pressed={item.value === type} onClick={() => setType(item.value)}>{item.name}</button>)}
      </div>
      <section className="ws-search-results" aria-label="Search results">
        {pattern && <p className="ws-inline-hint" role="status">{count === 1 ? "1 result" : `${count} results`}</p>}
        {pattern && results.length ? results.map(({ group, entries }) => (
          <section key={group.value} className="ws-search-group" aria-labelledby={`results-${group.value}`}>
            <h2 id={`results-${group.value}`}>{group.name}<span className="ws-section-count">{entries.length}</span></h2>
            <ul className="ws-rows">{entries.map(({ id, title, text }) => (
              <li key={id}><Link href={`/${group.value}?id=${id}`}><group.icon size={18} aria-hidden="true" /><span><strong>{highlight(title, pattern)}</strong>{text && <small className="ws-result-meta">{highlight(excerpt(text, pattern), pattern)}</small>}</span><ArrowUpRight className="ws-quick-arrow" size={17} aria-hidden="true" /></Link></li>
            ))}</ul>
          </section>
        ))
        : <WorkspaceEmpty icon={Search} title={terms.length ? "No matching items" : "Search your workspace"}>{terms.length ? "Try a different phrase or select another item type." : "Type a name, phrase, or keyword to find something you’ve created."}</WorkspaceEmpty>}
      </section>
    </div>
  );
}
