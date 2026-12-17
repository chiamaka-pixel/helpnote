import { Suspense } from "react";
import { WorkspaceLoading } from "@/components/workspace/shared";
import { PersonalNotePage } from "@/features/personal-notes/personal-note-page";
import type { ProjectParams } from "@/features/projects/project-model";

export const metadata = { title: "Journal · HelpNote" };

export default function JournalPage({ searchParams }: { searchParams: Promise<ProjectParams> }) {
  return <Suspense fallback={<WorkspaceLoading />}><PersonalNotePage kind="journal" searchParams={searchParams} /></Suspense>;
}
