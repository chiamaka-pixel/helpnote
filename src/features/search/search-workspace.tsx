"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, AudioLines, CheckSquare, FileText, Folder, Inbox, Search, Users, BriefcaseBusiness, CalendarDays, BookOpen, Banknote } from "lucide-react";
import { TextInput } from "@/components/ui/fields";
import { useWorkspace } from "@/components/workspace/session";
import { PageIntro, WorkspaceEmpty } from "@/components/workspace/shared";
import { searchProjectResults } from "@/features/projects/project-actions";
import { searchSharedResults } from "./shared-search-actions";
import { searchIntegrationResults } from "@/features/integration/integration-actions";
import { emptyMatches, integrationGroups, type IntegrationScope } from "@/features/integration/integration-model";
import { Button } from "@/components/ui/button";

const searchTypes = [
  { name: "All items", value: "all", icon: Search },
  { name: "Notes", value: "notes", icon: FileText },
  { name: "Tasks", value: "tasks", icon: CheckSquare },
  { name: "Projects", value: "projects", icon: Folder },
  { name: "Voice notes", value: "voice-notes", icon: AudioLines },
  { name: "Captures", value: "captures", icon: Inbox },
  { name: "People & organizations", value: "people", icon: Users },
  { name: "Jobs & applications", value: "jobs", icon: BriefcaseBusiness },
  { name: "Tech events", value: "events", icon: CalendarDays },
  { name: "Education & learning", value: "education", icon: BookOpen },
  { name: "CV & documents", value: "documents", icon: FileText },
  { name: "Clients & invoices", value: "business", icon: Banknote },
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
  const { savedNotes, tasks, recordings } = useWorkspace();
  const [query, setQuery] = useState("");
  const [type, setType] = useState<(typeof searchTypes)[number]["value"]>("all");
  const [attempt, retry] = useState(0);
  const [projectResult, setProjectResult] = useState<{ key: string; data: Awaited<ReturnType<typeof searchProjectResults>> }>();
  const [sharedResult, setSharedResult] = useState<{ key: string; data: Awaited<ReturnType<typeof searchSharedResults>> }>();
  const input = useRef<HTMLInputElement>(null);
  const [integrationResult, setIntegrationResult] = useState<{ key: string; data: Awaited<ReturnType<typeof searchIntegrationResults>> }>();
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const projectQuery = type === "all" || type === "projects" ? query.trim().slice(0, 160) : "";
  const requestKey = JSON.stringify([projectQuery, attempt]);
  const projectData = projectQuery && projectResult?.key === requestKey ? projectResult.data : undefined;
  const loadingProjects = Boolean(projectQuery && !projectData);
  const sharedScope = type === "all" || type === "captures" || type === "people" ? type : null;
  const sharedQuery = sharedScope ? query.trim().slice(0, 120) : "";
  const sharedKey = JSON.stringify([sharedQuery, sharedScope, attempt]);
  const sharedData = sharedQuery && sharedResult?.key === sharedKey ? sharedResult.data : undefined;
  const loadingShared = Boolean(sharedQuery && !sharedData);
  const integrationScope: IntegrationScope | null = type==="all" ? "all" : integrationGroups.find(group=>group===type)??null;
  const integrationQuery = integrationScope ? query.trim().slice(0,120) : "";
  const integrationKey = JSON.stringify([integrationQuery,integrationScope,attempt]);
  const integrationData = integrationQuery && integrationResult?.key===integrationKey ? integrationResult.data : undefined;
  const loadingIntegration = Boolean(integrationQuery && !integrationData);
  useEffect(()=>{
    if(!integrationScope || !integrationQuery) return;
    let current=true;
    const timer=window.setTimeout(async()=>{
      const data=await searchIntegrationResults(integrationQuery,integrationScope).catch(()=>({groups:emptyMatches(),limited:false,unavailable:true}));
      if(current) setIntegrationResult({key:integrationKey,data});
    },250);
    return()=>{current=false;window.clearTimeout(timer);};
  },[integrationScope,integrationQuery,integrationKey]);

  useEffect(() => {
    if (!projectQuery) return;
    let current = true;
    const timer = window.setTimeout(async () => {
      const data = await searchProjectResults(projectQuery).catch(() => ({ error: true as const }));
      if (current) setProjectResult({ key: requestKey, data });
    }, 250);
    return () => { current = false; window.clearTimeout(timer); };
  }, [projectQuery, requestKey]);
  useEffect(() => {
    if (!sharedScope || !sharedQuery) return;
    let current = true;
    const timer = window.setTimeout(async () => {
      const data = await searchSharedResults(sharedQuery, sharedScope)
        .catch(() => ({ captures: [], people: [], unavailable: true }));
      if (current) setSharedResult({ key: sharedKey, data });
    }, 250);
    return () => { current = false; window.clearTimeout(timer); };
  }, [sharedKey, sharedQuery, sharedScope]);
  const groups = {
    notes: savedNotes.map((note) => ({ id: note.id, title: note.title || "Untitled note", text: [note.category, note.text].filter(Boolean).join(" ") })),
    tasks: tasks.map((task) => ({ id: task.id, title: task.title, text: [task.description, task.priority].filter(Boolean).join(" · ") })),
    projects: projectData && "rows" in projectData ? (projectData.rows ?? []).map((project) => ({
      id: project.id, title: project.title,
      text: [project.archived_at && "Archived", project.working_name, project.industry].filter(Boolean).join(" · "),
    })) : [],
    "voice-notes": recordings.filter(({ status }) => status === "ready").map((recording) => ({ id: recording.id, title: recording.title, text: recording.savedTranscript })),
    captures: sharedData?.captures ?? [],
    people: sharedData?.people ?? [],
    ...(integrationData?.groups??emptyMatches()),
  };
  const pattern = terms.length ? new RegExp("(" + [...new Set(terms)].sort((a, b) => b.length - a.length)
    .map((term) => term.replace(/[^a-z0-9]/gi, "\\$&")).join("|") + ")", "gi") : null;
  const results = pattern ? searchTypes.flatMap((group) => {
    if (group.value === "all" || (type !== "all" && group.value !== type)) return [];
    const members = groups[group.value];
    const entries = group.value === "projects" || group.value === "captures" || group.value === "people" || integrationGroups.some(item=>item===group.value) ? members
      : members.filter(({ title, text }) => terms.every((term) => `${title} ${text}`.toLowerCase().includes(term)));
    return entries.length ? [{ entries, group }] : [];
  }) : [];
  const count = results.reduce((total, result) => total + result.entries.length, 0);

  useEffect(() => {
    if (window.matchMedia("(pointer: fine)").matches) input.current?.focus();
  }, []);

  return (
    <div className="ws-page ws-search-page">
      <PageIntro title="Search" description="Find work across all four workspaces, including jobs, events, courses and invoices." />
      <div className="ws-search-field ws-search-box"><Search size={18} aria-hidden="true" /><TextInput ref={input} id="workspace-search" aria-label="Search all workspace items" type="search" value={query} placeholder="Search your workspace…" onChange={(event) => setQuery(event.target.value)} /></div>
      <div className="ws-view-filters" role="group" aria-label="Search item type">
        {searchTypes.map((item) => <button key={item.value} type="button" aria-pressed={item.value === type} onClick={() => setType(item.value)}>{item.name}</button>)}
      </div>
      <section className="ws-search-results" aria-label="Search results">
      {(loadingProjects || loadingShared || loadingIntegration) && <p className="ws-inline-hint" role="status">Searching workspace records…</p>}
      {projectData && "error" in projectData && <p className="ws-inline-hint" role="status">Could not search projects. <Button variant="ghost" onClick={() => retry((value) => value + 1)}>Retry project search</Button></p>}
      {projectData && "more" in projectData && projectData.more && <p className="ws-inline-hint">Showing the first 20 project matches. Refine your search to see others.</p>}
      {sharedData?.unavailable && <p className="ws-inline-hint" role="status">Some shared records could not be searched. <Button variant="ghost" onClick={() => retry((value) => value + 1)}>Retry shared search</Button></p>}
      {integrationData?.unavailable && <p className="ws-inline-hint" role="status">Some Career, Education or Studio records could not be searched. <Button variant="ghost" onClick={()=>retry(value=>value+1)}>Retry</Button></p>}
      {integrationData?.limited && <p className="ws-inline-hint">Showing up to 15 matches per added workspace group. Refine your search to see other records.</p>}
      {pattern && !loadingProjects && !loadingShared && !loadingIntegration && <p className="ws-inline-hint" role="status">{count === 1 ? "1 result" : `${count} results`}</p>}
        {pattern && results.length ? results.map(({ group, entries }) => (
          <section key={group.value} className="ws-search-group" aria-labelledby={`results-${group.value}`}>
            <h2 id={`results-${group.value}`}>{group.name}<span className="ws-section-count">{entries.length}</span></h2>
            <ul className="ws-rows">{entries.map((entry) => (
              <li key={entry.id}><Link href={"href" in entry && typeof entry.href === "string" ? entry.href : group.value === "projects" ? `/projects/${entry.id}` : `/${group.value}?id=${entry.id}`}><group.icon size={18} aria-hidden="true" /><span><strong>{highlight(entry.title, pattern)}</strong>{entry.text && <small className="ws-result-meta">{highlight(excerpt(entry.text, pattern), pattern)}</small>}</span><ArrowUpRight className="ws-quick-arrow" size={17} aria-hidden="true" /></Link></li>
            ))}</ul>
          </section>
        ))
        : !loadingProjects && !loadingShared && !loadingIntegration && !integrationData?.unavailable && !sharedData?.unavailable && !(projectData && "error" in projectData) && <WorkspaceEmpty icon={Search} title={terms.length ? "No matching items" : "Search your workspace"}>{terms.length ? "Try a different phrase or select another item type." : "Type a name, phrase, or keyword to find something you’ve created."}</WorkspaceEmpty>}
      </section>
    </div>
  );
}
