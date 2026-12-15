"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { entryTypes, githubRepository, safeProjectUrl, validEstimate, type EntryKind, type ProjectEntryFields } from "./entry-model";
import { projectSession } from "./project-data";
import { isProjectId } from "./project-model";
import { date, option, text } from "./workspace-model";
import { projectHref, type ProjectSection } from "./workspace-navigation";
import type { WorkspaceActionState } from "./workspace-form";

async function entrySession(project: string, id: string) {
  if (!isProjectId(project) || !isProjectId(id)) return null;
  const session = await projectSession(true);
  if (!session) return null;
  const { data } = await session.client.from("projects").select("id")
    .eq("id", project).eq("user_id", session.owner).is("archived_at", null).maybeSingle();
  return data ? session : null;
}

export async function saveEntry(project: string, id: string, kind: EntryKind, section: ProjectSection, version: string | null,
  _state: WorkspaceActionState, form: FormData) {
  const session = await entrySession(project, id);
  if (!session || !Object.hasOwn(entryTypes, kind)) return { error: "This project entry is unavailable." };
  let values: Omit<ProjectEntryFields, "archived_at" | "search_document">;
  try {
    const details: Record<string, string> = {};
    for (const field of entryTypes[kind].fields) {
      const value = field.type === "date" ? date(form, field.name) ?? "" : text(form, field.name, field.max ?? 120, field.required);
      if (value && field.options && !option(field.options, value)) throw new Error(`Choose a valid ${field.label.toLowerCase()}.`);
      if (value && field.type === "url" && !safeProjectUrl(value)) throw new Error("Use an HTTP or HTTPS URL without embedded credentials.");
      if (value) details[field.name] = value;
      if (!value && field.required) throw new Error(`Enter ${field.label.toLowerCase()}.`);
    }
    const link = (key: string) => {
      const value = text(form, key, 36);
      if (value && !isProjectId(value)) throw new Error("Select a valid linked record.");
      return value || null;
    };
    if (kind === "issue" && details.status === "resolved" && !details.resolved_on) {
      details.resolved_on = new Intl.DateTimeFormat("sv-SE", { timeZone: "Africa/Lagos" }).format(new Date());
    }
    if (kind === "repository") {
      const repo = githubRepository(details.url ?? "");
      if (!repo) throw new Error("Enter an HTTPS GitHub owner/repository URL.");
      if (details.verification === "verified" && !details.verified_on) throw new Error("Enter the manual verification date.");
      Object.assign(details, repo);
    }
    if (kind === "commercial") {
      if ([details.development_cost, details.operating_cost].some((amount) => amount && !validEstimate(amount))) {
        throw new Error("Enter nonnegative monetary estimates with up to two decimal places.");
      }
      if (details.currency) details.currency = details.currency.toUpperCase();
      if ((details.currency || details.development_cost || details.operating_cost) && !/^[A-Z]{3}$/.test(details.currency ?? "")) {
        throw new Error("Enter a three-letter currency code for cost estimates.");
      }
    }
    values = { project_id: project, kind, title: text(form, "title", 180, true), body: text(form, "body", 12000), details,
      note_id: link("note_id"), task_id: link("task_id"), milestone_id: link("milestone_id"),
      requirement_id: kind === "decision" ? link("requirement_id") : null,
      recording_id: kind === "resource" ? link("recording_id") : null, transcript_id: kind === "resource" ? link("transcript_id") : null };
    if (kind === "resource") {
      const target = { note: values.note_id, task: values.task_id, recording: values.recording_id,
        transcript: values.transcript_id, ocr: values.note_id, research: values.note_id || details.url,
        technical: values.note_id || details.url, design: values.note_id || details.url, external: details.url };
      if (!target[details.type as keyof typeof target]) throw new Error("Choose the linked record or URL required by this resource type.");
      if (values.recording_id && values.transcript_id) throw new Error("Choose either a recording or a transcript for this resource.");
    }
  } catch (error) {
    return { error: (error as Error).message };
  }
  const records = session.client.from("project_entries");
  const response = version === null
    ? await records.upsert({ ...values, id, user_id: session.owner }, { onConflict: "id", ignoreDuplicates: true })
    : await records.update(values).eq("id", id).eq("user_id", session.owner).eq("project_id", project).eq("kind", kind)
      .eq("updated_at", version).is("archived_at", null).select("id").maybeSingle();
  if (response.error?.code === "23503") return { error: "Check the linked records. Tasks and milestones must belong to this project." };
  if (response.error?.code === "23505") return { error: "This repository is already linked to the project. Check current and archived entries." };
  if (response.error) return { error: "Could not save the entry. Check the fields and try again." };
  if (version !== null && !response.data) return { error: "The entry changed. Copy your edits before reopening it." };
  revalidatePath(`/projects/${project}`);
  redirect(projectHref(project, section, { entry: id, notice: "entry-saved" }));
}

export async function changeEntryArchive(project: string, id: string, section: ProjectSection, version: string, restore: boolean) {
  const session = await entrySession(project, id);
  if (!session) return { error: "This project entry is unavailable." };
  const { data, error } = await session.client.from("project_entries").update({ archived_at: restore ? null : new Date().toISOString() })
    .eq("id", id).eq("user_id", session.owner).eq("project_id", project).eq("updated_at", version).select("id").maybeSingle();
  if (error || !data) return { error: "Could not update the archive state. Reopen the entry before retrying." };
  revalidatePath(`/projects/${project}`);
  redirect(projectHref(project, section, restore ? {} : { entry: id, archived: "1" }));
}
