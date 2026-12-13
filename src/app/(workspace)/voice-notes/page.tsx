import { Suspense } from "react";
import { WorkspaceLoading } from "@/components/workspace/shared";
import { VoiceWorkspace } from "@/features/recordings/voice-workspace";

export const metadata = { title: "Voice Notes · HelpNote" };

export default function VoiceNotesPage() {
  return <Suspense fallback={<WorkspaceLoading />}><VoiceWorkspace /></Suspense>;
}
