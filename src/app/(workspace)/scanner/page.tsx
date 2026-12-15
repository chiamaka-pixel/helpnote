import { Suspense } from "react";
import { WorkspaceLoading } from "@/components/workspace/shared";
import { ScannerWorkspace } from "@/features/scanner/scanner-workspace";
import "@/features/scanner/scanner.css";

export const metadata = { title: "Document Scanner · HelpNote" };

export default function ScannerPage() {
  return <Suspense fallback={<WorkspaceLoading />}><ScannerWorkspace /></Suspense>;
}
