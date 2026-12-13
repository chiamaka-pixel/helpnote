import { Suspense } from "react";
import { WorkspaceLoading } from "@/components/workspace/shared";
import { NotesWorkspace } from "@/features/notes/notes-workspace";

export const metadata = { title: "My Notes · HelpNote" };

export default function NotesPage() {
  return <Suspense fallback={<WorkspaceLoading />}><NotesWorkspace /></Suspense>;
}
