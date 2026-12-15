import type { JSONContent } from "@tiptap/react";
import type { TranscriptionStatus } from "@/features/recordings/transcription";
import type { ThemePreference } from "@/lib/appearance";

export type Note = {
  id: string;
  title: string;
  category: string;
  document?: JSONContent;
  text: string;
  pinned: boolean;
  projectId: string;
  updatedAt: number;
  revision: number;
};

export const priorities = ["Low", "Normal", "High"] as const;
export type Task = {
  id: string;
  title: string;
  description: string;
  date: string;
  priority: (typeof priorities)[number];
  projectId: string;
  completed: boolean;
};

export const projectStatuses = ["Active", "On hold", "Completed"] as const;
export type Project = {
  id: string;
  title: string;
  description: string;
  status: (typeof projectStatuses)[number];
};

export type Recording = {
  id: string;
  title: string;
  path: string;
  mimeType: string;
  duration: number;
  createdAt: number;
  transcript: string;
  savedTranscript: string;
  transcriptionStatus: TranscriptionStatus;
  transcriptionLanguages: string[];
  transcriptionError?: string;
  status: "uploading" | "ready" | "deleting";
  uploadError?: string;
  localOnly?: boolean;
};

export type Category = { id: string; name: string };
export type Preferences = { theme: ThemePreference | null; timeZone: string };

export type WorkspaceData = {
  notes: Note[];
  tasks: Task[];
  projects: Project[];
  recordings: Recording[];
  categories: Category[];
  preferences: Preferences;
  email: string;
  userId: string;
};
