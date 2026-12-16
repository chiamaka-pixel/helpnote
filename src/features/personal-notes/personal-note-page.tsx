import { randomUUID } from "node:crypto";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowUpRight, BookOpen, ListChecks } from "lucide-react";
import { Alert } from "@/components/ui/feedback";
import { PageIntro, WorkspaceEmpty } from "@/components/workspace/shared";
import { calendarLabel, calendarToday, calendarZone } from "@/features/calendar/calendar-model";
import { projectSession } from "@/features/projects/project-data";
import type { ProjectParams } from "@/features/projects/project-model";
import { WorkspaceForm, type FormField } from "@/features/projects/workspace-form";
import { workspacePage, workspacePageSize } from "@/features/projects/workspace-model";
import { createPersonalNote } from "./personal-note-actions";
import type { PersonalNoteKind } from "./personal-note-model";
import "./personal-notes.css";

export async function PersonalNotePage({ kind, searchParams }: {
  kind: PersonalNoteKind; searchParams: Promise<ProjectParams>;
}) {
  const [params, session] = await Promise.all([searchParams, projectSession()]);
  if (!session) redirect("/login");
  const journal = kind === "journal";
  const root = journal ? "/journal" : "/lists";
  const page = workspacePage(params.page);
  const form = params.new === "1";
  const [entries, categories, settings] = await Promise.all([
    session.client.from("notes").select("id,title,journal_on,plain_text").eq("user_id", session.owner).eq("note_kind", kind)
      .order(journal ? "journal_on" : "updated_at", { ascending: false }).order("id")
      .range((page - 1) * workspacePageSize, page * workspacePageSize),
    form ? session.client.from("categories").select("id,name").eq("user_id", session.owner).order("name").limit(100) : null,
    form && journal ? session.client.from("user_settings").select("time_zone").eq("user_id", session.owner).maybeSingle() : null,
  ]);
  const fields: FormField[] = [
    ...(journal ? [{ name: "journal_on", label: "Entry date", type: "date" as const, required: true }] : []),
    { name: "title", label: "Title", required: !journal, max: 180 },
    ...(categories?.data?.length ? [{ name: "category", label: "Note category",
      options: Object.fromEntries(categories.data.map(({ id, name }) => [id, name])) }] : []),
    { name: "body", label: journal ? "Journal text" : "Checklist items (one per line)", type: "textarea", max: 12000 },
  ];
  const rows = entries.data?.slice(0, workspacePageSize) ?? [];
  const heading = journal ? "New journal entry" : "New list";
  return <div className="ws-page ws-personal-notes">
    <PageIntro title={journal ? "Journal" : "Lists"}
      description={journal ? "Keep dated entries in your private notes." : "Make checklists for shopping and errands."}
      aside={<Link className="hn-button" href={form ? root : `${root}?new=1`} data-variant={form ? "outline" : "primary"}>{form ? "Cancel" : heading}</Link>} />
    {form && <WorkspaceForm action={createPersonalNote.bind(null, randomUUID(), kind)} fields={fields}
      initial={journal ? { journal_on: calendarToday(new Date(), calendarZone(settings?.data?.time_zone)) } : undefined}
      heading={heading} submit={journal ? "Create entry" : "Create checklist"} />}
    {categories?.error && <Alert tone="warning" title="Note categories are temporarily unavailable." />}
    {entries.error ? <Alert tone="error" title={journal ? "Could not load your journal" : "Could not load your lists"} announce="assertive">
      <Link href={root}>Reload page</Link>
    </Alert> : <section className="ws-surface ws-personal-history" aria-label={journal ? "Journal history" : "Saved lists"}>
      {rows.length ? <ul className="ws-rows">{rows.map(({ id, title, plain_text, journal_on }) => <li key={id}>
        <Link href={`/notes?id=${id}`}>
          <span>
            <strong>{title || (journal ? "Journal entry" : "Untitled list")}</strong>
            {journal_on && <time dateTime={journal_on}>{calendarLabel(journal_on)}</time>}
            {plain_text && <small>{plain_text}</small>}
          </span>
          <ArrowUpRight size={16} aria-hidden="true" />
        </Link>
      </li>)}</ul> : <WorkspaceEmpty title={journal ? "No journal entries yet" : "No lists yet"} icon={journal ? BookOpen : ListChecks}>
        {journal ? "Create an entry to start your journal." : "Create a list and check items off as you go."}
      </WorkspaceEmpty>}
      {page > 1 || (entries.data?.length ?? 0) > workspacePageSize ? <nav className="ws-personal-pages" aria-label={journal ? "Journal pages" : "List pages"}>
        {page > 1 && <Link href={page === 2 ? root : `${root}?page=${page - 1}`}>Previous page</Link>}
        {(entries.data?.length ?? 0) > workspacePageSize && <Link href={`${root}?page=${page + 1}`}>Next page</Link>}
      </nav> : null}
    </section>}
  </div>;
}
