import { Suspense } from "react";
import { WorkspaceLoading } from "@/components/workspace/shared";
import { PersonalNotePage } from "@/features/personal-notes/personal-note-page";
import type { ProjectParams } from "@/features/projects/project-model";

export const metadata = { title: "Lists · HelpNote" };

export default function ListsPage({ searchParams }: { searchParams: Promise<ProjectParams> }) {
  return <Suspense fallback={<WorkspaceLoading />}><PersonalNotePage kind="shopping_list" searchParams={searchParams} /></Suspense>;
}
