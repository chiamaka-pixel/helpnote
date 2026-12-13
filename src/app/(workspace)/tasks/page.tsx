import { Suspense } from "react";
import { WorkspaceLoading } from "@/components/workspace/shared";
import { TasksWorkspace } from "@/features/tasks/tasks-workspace";

export const metadata = { title: "Tasks · HelpNote" };

export default function TasksPage() {
  return <Suspense fallback={<WorkspaceLoading />}><TasksWorkspace /></Suspense>;
}
