import { Suspense } from "react";
import { WorkspaceLoading } from "@/components/workspace/shared";
import { NotesWorkspace } from "@/features/notes/notes-workspace";
import { projectOptions } from "@/features/projects/project-data";
import { ProjectLoadError } from "@/features/projects/project-error";

export const metadata = { title: "My Notes · HelpNote" };

export default function NotesPage() {
  return <Suspense fallback={<WorkspaceLoading />}><NotesContent /></Suspense>;
}

async function NotesContent() {
  const projects = await projectOptions().catch(() => null);
  return projects ? <NotesWorkspace projects={projects} /> : <ProjectLoadError />;
}
