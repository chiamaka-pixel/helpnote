"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { projectSession } from "./project-data";
import { isProjectId } from "./project-model";
import { projectTemplates } from "./project-export-model";
import type { WorkspaceActionState } from "./workspace-form";

export async function applyTemplate(project: string, _previous: WorkspaceActionState, form: FormData) {
  const session = await projectSession(true);
  if (!session || !isProjectId(project)) return { error: "This project is unavailable." };
  const template = form.get("template");
  if (typeof template !== "string" || !Object.hasOwn(projectTemplates, template)) return { error: "Choose a template." };
  const { data, error } = await session.client.rpc("apply_project_template", { p_project: project, p_template: template });
  if (error) return { error: "Could not apply the template." };
  if (!data) return { error: "This template has already been applied to this project." };
  revalidatePath(`/projects/${project}`);
  redirect(`/projects/${project}?section=roadmap&notice=template-applied`);
}
