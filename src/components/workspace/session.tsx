"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { WorkspaceData } from "./model";
import { useWorkspaceData } from "./use-workspace-data";
import { useDisplayName } from "@/features/settings/use-display-name";

export { priorities, type Note, type Task } from "./model";

type WorkspaceContextValue = ReturnType<typeof useWorkspaceData> & { displayName: ReturnType<typeof useDisplayName> };
const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({ children, initial }: { children: ReactNode; initial: WorkspaceData }) {
  const workspace = useWorkspaceData(initial);
  const displayName = useDisplayName(initial.userId);
  return <WorkspaceContext.Provider value={{ ...workspace, displayName, hasPendingWork: workspace.hasPendingWork || displayName.saving }}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace() {
  const workspace = useContext(WorkspaceContext);
  if (!workspace) throw new Error("WorkspaceProvider is required.");
  return workspace;
}
