import { Suspense } from "react";
import { WorkspaceLoading } from "@/components/workspace/shared";
import { TasksWorkspace } from "@/features/tasks/tasks-workspace";
import { projectOptions } from "@/features/projects/project-data";
import { ProjectLoadError } from "@/features/projects/project-error";

export const metadata = { title: "Tasks · HelpNote" };

export default function TasksPage() {
  return <Suspense fallback={<WorkspaceLoading />}><TasksContent /></Suspense>;
}

async function TasksContent() {
  const projects = await projectOptions().catch(() => null);
  return projects ? <TasksWorkspace projects={projects} /> : <ProjectLoadError />;
}
