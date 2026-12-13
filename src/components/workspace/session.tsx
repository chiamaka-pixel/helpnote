"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { WorkspaceData } from "./model";
import { useWorkspaceData } from "./use-workspace-data";

export { priorities, projectStatuses, type Note, type Project, type Task } from "./model";

const WorkspaceContext = createContext<ReturnType<typeof useWorkspaceData> | null>(null);

export function WorkspaceProvider({ children, initial }: { children: ReactNode; initial: WorkspaceData }) {
  return <WorkspaceContext.Provider value={useWorkspaceData(initial)}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace() {
  const workspace = useContext(WorkspaceContext);
  if (!workspace) throw new Error("WorkspaceProvider is required.");
  return workspace;
}
