"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { activeProjectSession } from "./project-data";
import { isProjectId, projectPriorities } from "./project-model";
import { date, option, position, text } from "./workspace-model";
import { boardStatuses } from "./board-model";
import type { Update } from "@/lib/supabase/database";
import type { WorkspaceActionState } from "./workspace-form";

export async function saveBoardTask(project: string, id: string, version: string | null, moveOnly: boolean, _state: WorkspaceActionState, form: FormData) {
  const session = await activeProjectSession(project);
  if (!session || !isProjectId(id)) return { error: "This task is unavailable or the project is archived." };
  let changes: Update<"tasks">;
  try {
    const board_status = option(boardStatuses, text(form, "board_status", 24, true));
    if (!board_status) throw new Error("Select a board column.");
    changes = { board_status, position: position(form) };
    if (!moveOnly) {
      const priority = option(projectPriorities, text(form, "priority", 10, true));
      if (!priority) throw new Error("Select a priority.");
      const links = ["milestone_id", "parent_task_id", "depends_on_task_id"] as const;
      for (const key of links) {
        const value = text(form, key, 36);
        if (value && (!isProjectId(value) || value === id)) throw new Error("Select a valid linked record.");
        changes[key] = value || null;
      }
      changes = { ...changes, title: text(form, "title", 180, true), priority, due_date: date(form, "due_date"),
        description: text(form, "description", 16000), blocker: text(form, "blocker", 2000) };
    }
  } catch (error) {
    return { error: (error as Error).message };
  }
  const tasks = session.client.from("tasks");
  const response = version === null
    ? await tasks.upsert({ ...changes, title: changes.title ?? "", id, user_id: session.owner, project_id: project },
      { onConflict: "id", ignoreDuplicates: true })
    : await tasks.update(changes).eq("user_id", session.owner).eq("project_id", project).eq("id", id)
      .eq("updated_at", version).select("id").maybeSingle();
  if (response.error?.code === "23503") return { error: "Related tasks and milestones must belong to this project." };
  if (response.error?.code === "23514") return { error: "Check the task fields. Parent and dependency links cannot form a cycle." };
  if (response.error) return { error: "Could not save the task. Try again." };
  if (version !== null && !response.data) return { error: "The task changed. Reopen it before retrying." };
  revalidatePath(`/projects/${project}`);
  revalidatePath("/", "layout");
  redirect(`/projects/${project}?section=kanban&notice=task-saved`);
}
