import { randomUUID } from "node:crypto";
import Form from "next/form";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { FormLabel, Select, TextInput } from "@/components/ui/fields";
import { PageIntro } from "@/components/workspace/shared";
import type { Row } from "@/lib/supabase/database";
import { changeEntryArchive, saveEntry } from "./entry-actions";
import { entryTypes, safeProjectUrl, type EntryKind } from "./entry-model";
import { projectSession } from "./project-data";
import { ProjectLoadError } from "./project-error";
import { commercialStatuses, isProjectId, projectSearchQuery, type ProjectParams } from "./project-model";
import { WorkspaceForm, type FormField } from "./workspace-form";
import { workspacePage, workspacePageSize } from "./workspace-model";
import { ProjectPager, projectHref, projectSections, type ProjectSection } from "./workspace-navigation";

function EntryDescription({ entry, transcriptRecording }: { entry: Row<"project_entries">; transcriptRecording?: string }) {
  const config = entryTypes[entry.kind];
  return <section className="ws-detail-pane ws-project-detail" aria-label={config.label}>
    <h2>{entry.title}</h2>
    {entry.body && <div className="hn-workspace-record"><h3>{config.body}</h3><p className="ws-project-description">{entry.body}</p></div>}
    <dl className="hn-project-facts">{config.fields.map((field) => {
      const value = entry.details[field.name];
      if (!value) return null;
      const url = field.type === "url" && safeProjectUrl(value);
      return <div key={field.name}><dt>{field.label}</dt><dd>{url ? <a href={url.href} rel="noreferrer">{value}</a> : field.options?.[value] ?? value}</dd></div>;
    })}{entry.kind === "repository" && entry.details.owner && <div><dt>Repository owner</dt><dd>{entry.details.owner}</dd></div>}</dl>
    <p className="ws-inline-hint">Created {entry.created_at.slice(0, 10)} · Updated {entry.updated_at.slice(0, 10)}{entry.archived_at && " · Archived"}</p>
    <div className="ws-inline-actions">
      {entry.note_id && <Link className="hn-button" data-variant="outline" href={`/notes?id=${entry.note_id}`}>Open rich-text note</Link>}
      {entry.task_id && <Link className="hn-button" data-variant="outline" href={projectHref(entry.project_id, "kanban", { task: entry.task_id })}>Open linked task</Link>}
      {entry.milestone_id && <Link className="hn-button" data-variant="outline" href={projectHref(entry.project_id, "roadmap", { milestone: entry.milestone_id })}>Open linked milestone</Link>}
      {entry.requirement_id && <Link className="hn-button" data-variant="outline" href={projectHref(entry.project_id, "requirements", { entry: entry.requirement_id })}>Open linked requirement</Link>}
      {entry.recording_id && <Link className="hn-button" data-variant="outline" href={`/voice-notes?id=${entry.recording_id}`}>Open recording</Link>}
      {transcriptRecording && <Link className="hn-button" data-variant="outline" href={`/voice-notes?id=${transcriptRecording}`}>Open transcript</Link>}
    </div>
  </section>;
}

export async function ProjectEntries({ project, query, section, kinds }: {
  project: Row<"projects">; query: ProjectParams; section: ProjectSection; kinds: readonly EntryKind[];
}) {
  const session = await projectSession();
  if (!session) return <ProjectLoadError />;
  const { client, owner } = session;
  const page = workspacePage(query.page);
  const archived = query.archived === "1";
  const q = typeof query.q === "string" ? query.q.slice(0, 160).trim() : "";
  const search = projectSearchQuery(q);
  const kind = kinds.find((value) => value === query.kind);
  const selected = typeof query.entry === "string" && isProjectId(query.entry) ? query.entry : null;
  const creating = kinds.find((value) => value === query.new);
  const entries = client.from("project_entries");
  let listing = entries.select("id,title,kind,updated_at").eq("user_id", owner).eq("project_id", project.id).in("kind", kinds);
  listing = archived ? listing.not("archived_at", "is", null) : listing.is("archived_at", null);
  if (kind) listing = listing.eq("kind", kind);
  if (q && search) listing = listing.textSearch("search_document", search, { config: "simple" });
  const offset = (page - 1) * workspacePageSize;
  const [list, current] = await Promise.all([
    q && !search ? null : listing.order("updated_at", { ascending: false }).order("id").range(offset, offset + workspacePageSize),
    selected ? entries.select("*").eq("user_id", owner).eq("project_id", project.id).in("kind", kinds).eq("id", selected).maybeSingle() : null,
  ]);
  if (list?.error || current?.error) return <ProjectLoadError title="Could not load project documentation." />;
  const row = current?.data;
  const editKind = project.archived_at ? null : creating ?? (query.editEntry === "1" && row && !row.archived_at ? row.kind : null);
  const params: Record<string, string> = { ...(archived && { archived: "1" }), ...(q && { q }), ...(kind && { kind }) };
  const href = (extra: Record<string, string> = {}) => projectHref(project.id, section, { ...params, ...extra });
  const records = list?.data ?? [];
  const choices = editKind ? await Promise.all([
    client.from("notes").select("id,title").eq("user_id", owner).order("updated_at", { ascending: false }).limit(120),
    client.from("tasks").select("id,title").eq("user_id", owner).eq("project_id", project.id).order("title").limit(120),
    client.from("project_milestones").select("id,title").eq("user_id", owner).eq("project_id", project.id).order("position").limit(120),
  ]) : [];
  const requirements = editKind === "decision" ? await client.from("project_entries").select("id,title")
    .eq("user_id", owner).eq("project_id", project.id).eq("kind", "requirement").order("title").limit(120) : null;
  if (requirements?.error) return <ProjectLoadError title="Could not load available requirements." />;
  const requirementOptions = Object.fromEntries((requirements?.data ?? []).map((item) => [item.id, item.title]));
  if (row?.requirement_id && !requirementOptions[row.requirement_id]) requirementOptions[row.requirement_id] = "Current linked requirement";
  const [recordings, transcripts, selectedTranscript] = await Promise.all([
    editKind === "resource" ? client.from("recordings").select("id,title").eq("user_id", owner).eq("status", "ready").order("created_at", { ascending: false }).limit(120) : null,
    editKind === "resource" ? client.from("transcripts").select("id,recording_id").eq("user_id", owner).order("updated_at", { ascending: false }).limit(120) : null,
    row?.transcript_id ? client.from("transcripts").select("recording_id").eq("id", row.transcript_id).eq("user_id", owner).maybeSingle() : null,
  ]);
  if (recordings?.error || transcripts?.error || selectedTranscript?.error) return <ProjectLoadError title="Could not load the audio links." />;
  const recordingOptions = Object.fromEntries((recordings?.data ?? []).map((item) => [item.id, item.title]));
  const transcriptOptions = Object.fromEntries((transcripts?.data ?? []).map((item) => [item.id, recordingOptions[item.recording_id] ?? `Transcript ${item.id.slice(0, 8)}`]));
  if (row?.recording_id && !recordingOptions[row.recording_id]) recordingOptions[row.recording_id] = "Current linked recording";
  if (row?.transcript_id && !transcriptOptions[row.transcript_id]) transcriptOptions[row.transcript_id] = "Current linked transcript";
  const optionMap = (index: number, id?: string | null) => {
    const options = Object.fromEntries((choices[index]?.data ?? []).map((item) => [item.id, item.title || "Untitled note"]));
    if (id && !options[id]) options[id] = "Current linked record";
    return options;
  };
  const fields: FormField[] = editKind ? [
    { name: "title", label: "Title", max: 180, required: true },
    { name: "body", label: entryTypes[editKind].body, type: "textarea" },
    ...entryTypes[editKind].fields,
    { name: "note_id", label: "Rich-text note", options: optionMap(0, row?.note_id) },
    { name: "task_id", label: "Related task", options: optionMap(1, row?.task_id) },
    { name: "milestone_id", label: "Related milestone", options: optionMap(2, row?.milestone_id) },
    ...(editKind === "decision" ? [{ name: "requirement_id", label: "Related requirement", options: requirementOptions }] : []),
    ...(editKind === "resource" ? [
      { name: "recording_id", label: "Recording", options: recordingOptions },
      { name: "transcript_id", label: "Transcript", options: transcriptOptions },
    ] : []),
  ] : [];
  return <>
    {section === "overview" ? <h2>Project brief</h2> : <PageIntro title={`${projectSections[section]} · ${project.title}`} />}
    {section === "commercial" && <p>Commercial readiness · {project.commercial_status ? commercialStatuses[project.commercial_status] : "Not assessed"}.
      {" "}<Link href={`/projects/${project.id}?edit=1`}>Edit project status</Link></p>}
    {query.notice === "entry-saved" && <p role="status">Entry saved.</p>}
    <div className="ws-inline-actions">
      {!project.archived_at && kinds.map((recordKind) => <Link className="hn-button" data-variant="outline" key={recordKind}
        href={href({ new: recordKind })}>New {entryTypes[recordKind].label.toLowerCase()}</Link>)}
      <Link className="hn-button" data-variant="ghost" href={href({ archived: archived ? "0" : "1" })}>{archived ? "Current entries" : "Archived entries"}</Link>
    </div>
    <Form className="ws-form" action={`/projects/${project.id}`}>
      <input type="hidden" name="section" value={section} />
      {archived && <input type="hidden" name="archived" value="1" />}
      <div className="ws-form-grid">
        <div className="ws-field"><FormLabel htmlFor="entry-search">Search entries</FormLabel>
          <TextInput id="entry-search" name="q" type="search" defaultValue={q} maxLength={160} /></div>
        {kinds.length > 1 && <div className="ws-field"><FormLabel htmlFor="entry-kind">Entry type</FormLabel>
          <Select id="entry-kind" name="kind" defaultValue={kind ?? ""}><option value="">All entry types</option>
            {kinds.map((key) => <option key={key} value={key}>{entryTypes[key].label}</option>)}</Select></div>}
      </div>
      <Button type="submit" variant="outline">Search</Button>
    </Form>
    {selected && !row && <p role="status">Entry unavailable.</p>}
    {row && !editKind && <>
      <EntryDescription entry={row} transcriptRecording={selectedTranscript?.data?.recording_id} />
      {!project.archived_at && <div className="ws-inline-actions">
        {!row.archived_at && <Link className="hn-button" data-variant="outline" href={href({ entry: row.id, editEntry: "1" })}>Edit entry</Link>}
        <details className="hn-workspace-record"><summary>{row.archived_at ? "Restore entry…" : "Archive entry…"}</summary>
          <WorkspaceForm fields={[]} heading="" submit={row.archived_at ? "Confirm restore" : "Confirm archive"}
            action={changeEntryArchive.bind(null, project.id, row.id, section, row.updated_at, Boolean(row.archived_at))} />
        </details>
      </div>}
    </>}
    {editKind && (choices.some((choice) => choice.error) ? <ProjectLoadError title="Could not load available related records." />
      : <WorkspaceForm key={creating ? `new-${editKind}` : row?.id} fields={fields} heading={creating ? `New ${entryTypes[editKind].label.toLowerCase()}` : "Edit entry"}
        submit="Save entry" initial={creating || !row ? {} : { title: row.title, body: row.body, ...row.details,
          note_id: row.note_id, task_id: row.task_id, milestone_id: row.milestone_id, requirement_id: row.requirement_id,
          recording_id: row.recording_id, transcript_id: row.transcript_id }}
        action={saveEntry.bind(null, project.id, creating ? randomUUID() : row?.id ?? randomUUID(), editKind, section, creating ? null : row?.updated_at ?? null)} />)}
    <section className="ws-list-pane" aria-label="Project entries">
      {records.length ? <ul className="ws-rows">{records.slice(0, workspacePageSize).map((record) => <li key={record.id}>
        <Link href={href({ entry: record.id })}>
          <span className="ws-project-index-text"><strong>{record.title}</strong><small>
            {entryTypes[record.kind].label} · {record.updated_at.slice(0, 10)}</small></span>
        </Link>
      </li>)}</ul> : <p className="ws-inline-hint">No entries in this view.</p>}
    </section>
    <ProjectPager project={project.id} section={section} page={page} more={records.length > workspacePageSize} params={params} />
  </>;
}
