import { Suspense } from "react";
import { WorkspaceLoading } from "@/components/workspace/shared";
import { ProjectsWorkspace } from "@/features/projects/projects-workspace";

export const metadata = { title: "Projects · HelpNote" };

export default function ProjectsPage() {
  return <Suspense fallback={<WorkspaceLoading />}><ProjectsWorkspace /></Suspense>;
}
