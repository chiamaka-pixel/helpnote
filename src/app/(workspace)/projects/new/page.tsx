import { randomUUID } from "node:crypto";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { PageIntro, WorkspaceLoading } from "@/components/workspace/shared";
import { projectSession } from "@/features/projects/project-data";
import { ProjectForm } from "@/features/projects/project-form";

export const metadata = { title: "New project · HelpNote" };

async function NewProject() {
  if (!await projectSession()) redirect("/login");
  return <div className="ws-page">
    <PageIntro title="New project" />
    <ProjectForm id={randomUUID()} version={null} />
  </div>;
}

export default function NewProjectPage() {
  return <Suspense fallback={<WorkspaceLoading />}><NewProject /></Suspense>;
}
