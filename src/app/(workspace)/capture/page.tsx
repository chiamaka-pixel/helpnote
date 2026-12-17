import { randomUUID } from "node:crypto";
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Inbox } from "lucide-react";
import { Alert } from "@/components/ui/feedback";
import { PageIntro, WorkspaceEmpty, WorkspaceLoading } from "@/components/workspace/shared";
import { processCapture, saveCapture, setCaptureArchived } from "@/features/capture/capture-actions";
import { safeProjectUrl } from "@/features/projects/entry-model";
import { projectSession } from "@/features/projects/project-data";
import { isProjectId, type ProjectParams } from "@/features/projects/project-model";
import { workspacePage } from "@/features/projects/workspace-model";
import { WorkspaceForm, type FormField } from "@/features/projects/workspace-form";
import "./capture.css";

export const metadata = { title: "Capture Inbox · HelpNote" };
const pageSize = 12;
const fields: FormField[] = [
  { name: "title", label: "Title", max: 180 },
  { name: "source_url", label: "Source link", type: "url", max: 2048 },
  { name: "body", label: "Captured text", type: "textarea", max: 12000 },
];
const notices = {
  saved: "Capture saved.", processed: "Capture processed.", archived: "Capture archived.", restored: "Capture restored.",
} as const;

async function CaptureContent({ searchParams }: { searchParams: Promise<ProjectParams> }) {
  const [params, session] = await Promise.all([searchParams, projectSession()]);
  if (!session) redirect("/login");
  const archived = params.view === "archive";
  const page = workspacePage(params.page);
  const openId = typeof params.open === "string" && isProjectId(params.open) ? params.open : null;
  const query = session.client.from("capture_items")
    .select("id,title,body,source_url,created_at,updated_at,archived_at,processed_as,note_id,task_id")
    .eq("user_id", session.owner);
  const selectedView = archived ? query.not("archived_at", "is", null) : query.is("archived_at", null);
  const { data, error } = await (openId ? selectedView.eq("id", openId) : selectedView)
    .order(archived ? "archived_at" : "created_at", { ascending: false }).order("id")
    .range(openId ? 0 : (page - 1) * pageSize, openId ? 0 : page * pageSize);
  const shown = data?.slice(0, pageSize) ?? [];
  const editId = typeof params.edit === "string" && isProjectId(params.edit) ? params.edit : null;
  const editing = !archived ? shown.find((row) => row.id === editId && !row.processed_as) : undefined;
  const choosing = !archived && (params.destination === "note" || params.destination === "task") ? params.destination : null;
  const captureId = typeof params.capture === "string" && isProjectId(params.capture) ? params.capture : null;
  const selected = choosing ? shown.find((row) => row.id === captureId && !row.processed_as) : undefined;
  const candidates = selected && choosing ? await session.client.from(choosing === "note" ? "notes" : "tasks")
    .select("id,title").eq("user_id", session.owner).order("updated_at", { ascending: false }).order("id").limit(100) : null;
  const notice = typeof params.notice === "string" && Object.hasOwn(notices, params.notice)
    ? notices[params.notice as keyof typeof notices] : undefined;
  const composerKey = editing?.id ?? (typeof params.saved === "string" && isProjectId(params.saved) ? params.saved : "new");
  const href = (number: number, extras: Record<string, string> = {}) => {
    const values = new URLSearchParams({ ...(archived ? { view: "archive" } : {}), ...(openId ? { open: openId } : {}),
      ...(number === 1 ? {} : { page: String(number) }), ...extras });
    return values.size ? `/capture?${values}` : "/capture";
  };

  return <div className="ws-page ws-capture-page">
    <PageIntro title="Capture Inbox" description="Save a draft now and organize it as a note or task when you’re ready."
      aside={openId && <Link className="hn-button" data-variant="outline" href="/capture">All captures</Link>} />
    {!archived && !error && <WorkspaceForm key={composerKey} action={saveCapture.bind(null, editing?.id ?? randomUUID(), editing?.updated_at ?? null)}
      fields={fields} initial={editing} heading={editing ? "Edit capture" : "New capture"} submit={editing ? "Save changes" : "Save capture"} />}
    {editing && <Link href={href(page)}>Cancel editing</Link>}
    {notice && <Alert tone="success" title={notice} announce="polite" />}
    <section className="ws-surface ws-capture-inbox" aria-label={archived ? "Archived captures" : "Inbox captures"}>
      <nav className="ws-capture-views" aria-label="Capture views">
        <Link href="/capture" aria-current={archived ? undefined : "page"}>Inbox</Link>
        <Link href="/capture?view=archive" aria-current={archived ? "page" : undefined}>Archive</Link>
      </nav>
      {error ? <Alert tone="error" title="Could not open your captures" announce="assertive"><Link href={href(page)}>Reload inbox</Link></Alert>
        : shown.length ? <ul className="ws-capture-list">{shown.map((item) => {
          const source = item.source_url && safeProjectUrl(item.source_url);
          const target = item.note_id ? `/notes?id=${item.note_id}` : item.task_id ? `/tasks?id=${item.task_id}` : null;
          return <li key={item.id}>
            <div className="ws-capture-title">
              <h2>{item.title || (item.body ? "Text capture" : "Link capture")}</h2>
              <time dateTime={item.created_at}>{item.created_at.slice(0, 10)}</time>
            </div>
            {item.body && <p className="ws-capture-body">{item.body}</p>}
            {source && <Link className="ws-capture-source" href={source.href} target="_blank" rel="noopener noreferrer">{source.href}</Link>}
            {target && <p><Link href={target}>Open {item.note_id ? "note" : "task"}</Link></p>}
            {item.processed_as && !target && <p>The linked {item.processed_as} was removed.</p>}
            <div className="ws-capture-controls">
              {!archived && !item.processed_as && <>
                <Link className="hn-button" data-variant="outline" href={href(page, { edit: item.id })}>Edit capture</Link>
                <Link className="hn-button" data-variant="outline" href={href(page, { capture: item.id, destination: "note" })}>Process as note</Link>
                <Link className="hn-button" data-variant="outline" href={href(page, { capture: item.id, destination: "task" })}>Process as task</Link>
              </>}
              <WorkspaceForm action={setCaptureArchived.bind(null, item.id, !archived, item.updated_at)}
                fields={[]} heading="" submit={archived ? "Restore capture" : "Archive capture"} />
            </div>
            {selected?.id === item.id && choosing && (candidates?.error
              ? <Alert tone="error" title="Could not load available records. Reopen this capture to try again." />
              : <div className="ws-capture-destination">
                <p>Leave the selection blank to create a new {choosing}. Linking an existing record preserves its content.</p>
                <WorkspaceForm key={choosing} action={processCapture.bind(null, item.id, choosing)}
                  fields={[{ name: "destination", label: `Recent ${choosing}s`, options: Object.fromEntries(
                    (candidates?.data ?? []).map(({ id, title }) => [id, title || "Untitled note"]),
                  ) }]} heading={`Save as ${choosing}`} submit={`Save as ${choosing}`} />
                <Link href={href(page)}>Cancel processing</Link>
              </div>)}
          </li>;
        })}</ul> : <WorkspaceEmpty icon={Inbox} title={openId ? "Capture unavailable" : archived ? "No archived captures" : "Your inbox is empty"}>
          {openId ? "It may have been archived. Open the inbox to continue." : archived ? "Archived captures appear here." : "Add text, a link, or a title to save something for later."}
        </WorkspaceEmpty>}
      {page > 1 || (data?.length ?? 0) > pageSize ? <nav className="ws-capture-views" aria-label="Capture pages">
        {page > 1 && <Link href={href(page - 1)}>Previous page</Link>}
        {(data?.length ?? 0) > pageSize && <Link href={href(page + 1)}>Next page</Link>}
      </nav> : null}
    </section>
  </div>;
}

export default function CapturePage({ searchParams }: { searchParams: Promise<ProjectParams> }) {
  return <Suspense fallback={<WorkspaceLoading />}><CaptureContent searchParams={searchParams} /></Suspense>;
}
