"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { textDocument } from "@/components/workspace/note-text";
import { projectSession } from "@/features/projects/project-data";
import { isProjectId } from "@/features/projects/project-model";
import { date, text } from "@/features/projects/workspace-model";
import type { WorkspaceActionState } from "@/features/projects/workspace-form";
import { checklistDocument, type PersonalNoteKind } from "./personal-note-model";

export async function createPersonalNote(
  id: string, kind: PersonalNoteKind, _state: WorkspaceActionState, form: FormData,
): Promise<WorkspaceActionState> {
  const session = await projectSession(true);
  if (!session || !isProjectId(id) || (kind !== "journal" && kind !== "shopping_list")) {
    return { error: "This form is unavailable." };
  }
  let fields;
  try {
    const journal_on = kind === "journal" ? date(form, "journal_on") : null;
    if (kind === "journal" && !journal_on) return { error: "Enter the journal entry’s date." };
    const title = text(form, "title", 180, kind === "shopping_list") || "Journal entry";
    const content = text(form, "body", 12000);
    const category_id = text(form, "category", 36) || null;
    if (category_id && !isProjectId(category_id)) return { error: "Choose an available note category." };
    const items = kind === "shopping_list" ? content.split(/\r\n?|\n/).map((line) => line.trim()).filter(Boolean) : [];
    if (items.length > 100) return { error: "Enter up to 100 checklist items at a time." };
    fields = {
      id, user_id: session.owner, title, note_kind: kind, journal_on, category_id,
      plain_text: kind === "journal" ? content : items.join("\n"),
      document: kind === "journal" ? textDocument(content) : checklistDocument(items),
    };
  } catch {
    return { error: "Check required fields and character limits." };
  }
  const { error } = await session.client.from("notes").upsert(fields, { onConflict: "id", ignoreDuplicates: true });
  if (error?.code === "23503") return { error: "That note category is unavailable." };
  if (error) return { error: "Could not create the note. Your draft is still in the form." };
  const saved = await session.client.from("notes").select("note_kind,title,journal_on,category_id,plain_text")
    .eq("id", id).eq("user_id", session.owner).maybeSingle();
  if (saved.error || !saved.data) return { error: "Could not confirm the save. Try again." };
  if (saved.data.note_kind !== kind || saved.data.title !== fields.title || saved.data.journal_on !== fields.journal_on
    || saved.data.category_id !== fields.category_id || saved.data.plain_text !== fields.plain_text) {
    return { error: "This form already saved a different version. Open the saved note to continue editing it." };
  }
  revalidatePath(kind === "journal" ? "/journal" : "/lists");
  revalidatePath("/notes");
  redirect(`/notes?id=${id}`);
}
