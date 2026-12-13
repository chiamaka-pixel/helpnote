import { WorkspaceShell } from "@/components/workspace/shell";
import "@/components/workspace/workspace.css";

export default function WorkspaceLayout({ children }: LayoutProps<"/">) {
  return <WorkspaceShell>{children}</WorkspaceShell>;
}
