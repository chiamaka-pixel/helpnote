"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { projectSession } from "./project-data";
import { isProjectId, projectPriorities } from "./project-model";
import { date, milestoneStatuses, option, position, text, type MilestoneFields } from "./workspace-model";
import type { WorkspaceActionState } from "./workspace-form";

export async function saveMilestone(project: string, id: string, version: string | null, _state: WorkspaceActionState, form: FormData) {
  const session = await projectSession(true);
  if (!session || !isProjectId(project) || !isProjectId(id)) return { error: "This milestone is unavailable." };
  let values: Omit<MilestoneFields, "archived_at">;
  try {
    const status = option(milestoneStatuses, text(form, "status", 30, true));
    const priority = option(projectPriorities, text(form, "priority", 10, true));
    const start_date = date(form, "start_date");
    const target_date = date(form, "target_date");
    if (!status || !priority) throw new Error("Select a valid status and priority.");
    if (start_date && target_date && target_date < start_date) throw new Error("Target date must be on or after the start date.");
    const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Africa/Lagos" }).format(new Date());
    const completed_on = status === "completed" ? date(form, "completed_on") ?? today : null;
    if (completed_on && completed_on > today) throw new Error("Completion cannot be in the future.");
    values = { project_id: project, title: text(form, "title", 160, true), description: text(form, "description", 12000), status,
      priority, phase: text(form, "phase", 120) || null, start_date, target_date, completed_on, position: position(form), criteria: text(form, "criteria", 12000) };
  } catch (error) {
    return { error: (error as Error).message };
  }
  const query = session.client.from("project_milestones");
  const response = version === null
    ? await query.upsert({ ...values, id, user_id: session.owner }, { onConflict: "id", ignoreDuplicates: true })
    : await query.update(values).eq("user_id", session.owner).eq("project_id", project).eq("id", id)
      .eq("updated_at", version).is("archived_at", null).select("id").maybeSingle();
  if (response.error) return { error: "Could not save the milestone. Check the fields and try again." };
  if (version !== null && !response.data) return { error: "This milestone changed. Copy your edits and reopen it before saving." };
  revalidatePath(`/projects/${project}`);
  redirect(`/projects/${project}?section=roadmap&notice=${version ? "milestone-saved" : "milestone-created"}`);
}

export async function archiveMilestone(project: string, id: string, version: string, restore: boolean): Promise<WorkspaceActionState> {
  const session = await projectSession(true);
  if (!session || !isProjectId(project) || !isProjectId(id)) return { error: "This milestone is unavailable." };
  const { data, error } = await session.client.from("project_milestones")
    .update({ archived_at: restore ? null : new Date().toISOString() }).eq("user_id", session.owner)
    .eq("project_id", project).eq("id", id).eq("updated_at", version).select("id").maybeSingle();
  if (error || !data) return { error: "Could not change the archive state. Reopen the milestone and try again." };
  revalidatePath(`/projects/${project}`);
  redirect(`/projects/${project}?section=roadmap${restore ? "" : "&archived=1"}&notice=${restore ? "milestone-restored" : "milestone-archived"}`);
}
