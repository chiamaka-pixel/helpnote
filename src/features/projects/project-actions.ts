"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { projectSession } from "./project-data";
import { isProjectId, legacyProjectStatus, readProjectFields } from "./project-model";

type ActionState = { error: string };

export async function saveProject(id: string, version: string | null, _previous: ActionState, form: FormData): Promise<ActionState> {
  const session = await projectSession(true);
  if (!session) return { error: "Sign in as the workspace owner to save projects." };
  if (!isProjectId(id)) return { error: "This project could not be identified." };
  const parsed = readProjectFields(form);
  if ("error" in parsed) return parsed;
  const { client, owner } = session;
  const values = parsed.values;
  const legacy = values.development_status ? { status: legacyProjectStatus(values.development_status) } : {};
  if (version === null) {
    const { error } = await client.from("projects").upsert({ ...values, ...legacy, id, user_id: owner },
      { onConflict: "id", ignoreDuplicates: true });
    if (error) return { error: "Could not create the project. Try again." };
    const { data, error: readError } = await client.from("projects").select(
      "title,description,working_name,project_type,industry,development_status,commercial_status,priority,start_date,target_date",
    ).eq("id", id).eq("user_id", owner).maybeSingle();
    if (readError || !data) return { error: "Could not confirm the save. Try again." };
    if (Object.keys(values).some((key) => data[key as keyof typeof values] !== values[key as keyof typeof values])) {
      return { error: "This form already created a project. Open it from the Projects list to apply further edits." };
    }
  } else {
    const { description, ...metadata } = values;
    const changes = form.has("description") ? { ...metadata, description } : metadata;
    const { data, error } = await client.from("projects").update({ ...changes, ...legacy })
      .eq("id", id).eq("user_id", owner).eq("updated_at", version).select("id").maybeSingle();
    if (error) return { error: "Could not save the project. Try again." };
    if (!data) return { error: "The project changed after you opened this form. Keep a copy of your edits and reopen the project before saving." };
  }
  revalidatePath("/projects");
  revalidatePath(`/projects/${id}`);
  redirect(`/projects/${id}?notice=${version === null ? "created" : "saved"}`);
}

export async function changeProjectArchive(id: string, archived: boolean, version: string): Promise<ActionState> {
  const session = await projectSession(true);
  if (!session) return { error: "Sign in as the workspace owner to change a project." };
  if (!isProjectId(id)) return { error: "This project could not be identified." };
  const { data, error } = await session.client.from("projects")
    .update({ archived_at: archived ? new Date().toISOString() : null })
    .eq("id", id).eq("user_id", session.owner).eq("updated_at", version).select("id").maybeSingle();
  if (error) return { error: "Could not change the archive state. Try again." };
  if (!data) return { error: "The project changed. Reopen it before trying again." };
  revalidatePath("/projects");
  revalidatePath(`/projects/${id}`);
  redirect(`/projects/${id}?notice=${archived ? "archived" : "restored"}`);
}

export async function searchProjectResults(query: string) {
  if (typeof query !== "string") return { error: true as const };
  const search = query.trim().slice(0, 160);
  if (!search) return { rows: [] };
  const session = await projectSession();
  if (!session) return { error: true as const };
  const size = 20;
  const { data, error } = await session.client.rpc("search_workspace_projects", { p_query: search });
  if (error) return { error: true as const };
  return { rows: data.slice(0, size), more: data.length > size };
}
