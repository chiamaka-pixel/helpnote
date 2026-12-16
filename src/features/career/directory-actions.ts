"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isProjectId } from "@/features/projects/project-model";
import { directorySession } from "./directory-data";
import { directoryTables, readDirectoryFields, type DirectoryFields, type DirectoryKind } from "./directory-model";

type DirectoryAction = { error: string };
const base = "/career/people";

function refreshDirectory() {
  revalidatePath("/career");
  revalidatePath(base, "layout");
}

export async function saveDirectoryRecord(kind: DirectoryKind, id: string, version: string | null,
  _previous: DirectoryAction, form: FormData): Promise<DirectoryAction> {
  if (!Object.hasOwn(directoryTables, kind) || !isProjectId(id)) return { error: "Invalid directory record." };
  const parsed = readDirectoryFields(form);
  if ("error" in parsed) return parsed;
  const session = await directorySession(true);
  if (!session) return { error: "Sign in as the workspace owner to edit the directory." };

  const { client, owner } = session;
  const table = directoryTables[kind];
  if (version === null) {
    const { error } = await client.from(table).upsert({ ...parsed.values, id, user_id: owner }, {
      onConflict: "id", ignoreDuplicates: true,
    });
    if (error) return { error: "Could not create the record. Your form is still available to retry." };
    const { data, error: readError } = await client.from(table).select("name,category,detail,city,email,phone,website,notes")
      .eq("id", id).eq("user_id", owner).maybeSingle();
    if (readError || !data) return { error: "Could not confirm the save. Retry the same form." };
    if ((Object.keys(parsed.values) as (keyof DirectoryFields)[]).some((key) => data[key] !== parsed.values[key])) {
      return { error: "This form already created a record. Open it from the directory to edit it." };
    }
  } else {
    const { data, error } = await client.from(table).update(parsed.values).eq("id", id).eq("user_id", owner)
      .eq("updated_at", version).is("archived_at", null).select("id").maybeSingle();
    if (error) return { error: "Could not save the record. Your form is still available to retry." };
    if (!data) return { error: "This record changed or was archived. Keep a copy of your edits and reopen it." };
  }
  refreshDirectory();
  redirect(`${base}/${kind}/${id}?notice=${version === null ? "created" : "saved"}`);
}

export async function archiveDirectoryRecord(kind: DirectoryKind, id: string, version: string, archived: boolean): Promise<DirectoryAction> {
  if (!Object.hasOwn(directoryTables, kind) || !isProjectId(id)) return { error: "Invalid directory record." };
  const session = await directorySession(true);
  if (!session) return { error: "Sign in as the workspace owner to edit the directory." };
  const { data, error } = await session.client.from(directoryTables[kind])
    .update({ archived_at: archived ? new Date().toISOString() : null }).eq("id", id)
    .eq("user_id", session.owner).eq("updated_at", version).select("id").maybeSingle();
  if (error) return { error: "Could not change the archive state. Try again." };
  if (!data) return { error: "This record changed. Reopen it before trying again." };
  refreshDirectory();
  redirect(`${base}/${kind}/${id}?notice=${archived ? "archived" : "restored"}`);
}

export async function changeAffiliation(kind: DirectoryKind, id: string, remove: boolean,
  _previous: DirectoryAction, form: FormData): Promise<DirectoryAction> {
  const related = form.get("related");
  if (!Object.hasOwn(directoryTables, kind) || !isProjectId(id) || typeof related !== "string" || !isProjectId(related)) {
    return { error: "Choose a directory record to link or unlink." };
  }
  const session = await directorySession(true);
  if (!session) return { error: "Sign in as the workspace owner to update affiliations." };
  const contact_id = kind === "contacts" ? id : related;
  const organization_id = kind === "organizations" ? id : related;
  const { error } = remove
    ? await session.client.from("contact_affiliations").delete().eq("user_id", session.owner).eq("contact_id", contact_id)
      .eq("organization_id", organization_id)
    : await session.client.from("contact_affiliations").upsert({ user_id: session.owner, contact_id, organization_id }, {
      onConflict: "user_id,contact_id,organization_id", ignoreDuplicates: true,
    });
  if (error) return { error: "Could not update this affiliation. Verify both records are active and try again." };
  refreshDirectory();
  redirect(`${base}/${kind}/${id}?notice=${remove ? "unlinked" : "linked"}`);
}
