"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { safeProjectUrl } from "@/features/projects/entry-model";
import { projectSession } from "@/features/projects/project-data";
import { isProjectId } from "@/features/projects/project-model";
import type { WorkspaceActionState } from "@/features/projects/workspace-form";
import { text } from "@/features/projects/workspace-model";

export async function saveCapture(
  id: string, version: string | null, _state: WorkspaceActionState, form: FormData,
): Promise<WorkspaceActionState> {
  const session = await projectSession(true);
  if (!session || !isProjectId(id)) return { error: "This capture is unavailable." };
  let values;
  try {
    const title = text(form, "title", 180);
    const body = text(form, "body", 12000);
    const url = text(form, "source_url", 2048);
    if (!title && !body && !url) return { error: "Add a title, some text, or a link." };
    const parsed = url ? safeProjectUrl(url) : null;
    if (url && !parsed) return { error: "Use an HTTP or HTTPS link without embedded credentials." };
    const source_url = parsed?.href ?? null;
    if (source_url && source_url.length > 2048) return { error: "The link is too long." };
    values = { title, body, source_url };
  } catch {
    return { error: "Check the capture fields and character limits." };
  }

  const captures = session.client.from("capture_items");
  if (version === null) {
    const { error } = await captures.upsert({ ...values, id, user_id: session.owner },
      { onConflict: "id", ignoreDuplicates: true });
    if (error) return { error: "Could not save the capture. Your draft is still in the form." };
    const saved = await session.client.from("capture_items").select("title,body,source_url")
      .eq("id", id).eq("user_id", session.owner).maybeSingle();
    if (saved.error || !saved.data) return { error: "Could not confirm the save. Try again." };
    if (saved.data.title !== values.title || saved.data.body !== values.body || saved.data.source_url !== values.source_url) {
      return { error: "This draft was already saved. Open it from the inbox to make further edits." };
    }
  } else {
    const { data, error } = await captures.update(values).eq("id", id).eq("user_id", session.owner)
      .eq("updated_at", version).is("archived_at", null).is("processed_at", null).select("id").maybeSingle();
    if (error) return { error: "Could not save the changes. Try again." };
    if (!data) return { error: "This capture changed. Keep a copy of your edits and reopen it." };
  }
  revalidatePath("/capture");
  redirect(`/capture?notice=saved&saved=${id}`);
}

export async function setCaptureArchived(id: string, archive: boolean, version: string): Promise<WorkspaceActionState> {
  const session = await projectSession(true);
  if (!session || !isProjectId(id)) return { error: "This capture is unavailable." };
  const { data, error } = await session.client.from("capture_items").update({ archived_at: archive ? new Date().toISOString() : null })
    .eq("id", id).eq("user_id", session.owner).eq("updated_at", version).select("id").maybeSingle();
  if (error || !data) return { error: "Could not update the archive state. Reopen the capture and try again." };
  revalidatePath("/capture");
  redirect(archive ? "/capture?view=archive&notice=archived" : "/capture?notice=restored");
}

export async function processCapture(
  id: string, kind: "note" | "task", _state: WorkspaceActionState, form: FormData,
): Promise<WorkspaceActionState> {
  const session = await projectSession(true);
  if (!session || !isProjectId(id) || (kind !== "note" && kind !== "task")) return { error: "This capture is unavailable." };
  let existing;
  try {
    existing = text(form, "destination", 36);
  } catch {
    return { error: "Choose a valid destination." };
  }
  if (existing && !isProjectId(existing)) return { error: "Choose a valid destination." };

  const { error } = await session.client.rpc("process_capture_item", {
    p_capture: id, p_kind: kind, ...(existing ? { p_existing: existing } : {}),
  });
  if (error?.code === "P0002") return { error: "Could not find the capture or selected record. Reopen this capture and try again." };
  if (error?.code === "23514") return { error: "This capture was archived or processed. Reopen it to check its current state." };
  if (error) return { error: "Could not process the capture. Try again." };
  revalidatePath("/capture");
  revalidatePath(kind === "note" ? "/notes" : "/tasks");
  redirect("/capture?notice=processed");
}
