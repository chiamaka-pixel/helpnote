import type { JSONContent } from "@tiptap/react";
import type { Recording, Task } from "@/components/workspace/model";
import type { LegacyStatus, ProjectFields, ProjectOption } from "@/features/projects/project-model";
import type { ThemePreference } from "@/lib/appearance";
import type { MilestoneFields } from "@/features/projects/workspace-model";
import type { TaskBoardFields } from "@/features/projects/board-model";
import type { ProjectEntryFields } from "@/features/projects/entry-model";
import type { ProjectWorkspaceSummary } from "@/features/projects/project-summary";

type Base = { id: string; user_id: string; created_at: string; updated_at: string };
type Table<Columns, Required extends keyof Columns = never, ReadOnly extends keyof Columns = never> = {
  Row: Base & Columns;
  Insert: Partial<Base & Omit<Columns, ReadOnly>> & Pick<Columns, Required>;
  Update: Partial<Base & Omit<Columns, ReadOnly>>;
  Relationships: [];
};

export type Database = {
  public: {
    Tables: {
      profiles: Table<Record<never, never>>;
      categories: Table<{ name: string }, "name">;
      notes: Table<{
        category_id: string | null; project_id: string | null; title: string; document: JSONContent | null;
        plain_text: string; pinned: boolean; revision: number; save_token: string | null;
      }, never, "revision">;
      tasks: Table<TaskBoardFields & {
        project_id: string | null; title: string; description: string; due_date: string | null;
        priority: Task["priority"]; status: "open" | "completed";
      }, "title">;
      projects: Table<ProjectFields & {
        status: LegacyStatus; archived_at: string | null; search_document: string; inventory_key: string | null;
      }, "title", "search_document">;
      project_milestones: Table<MilestoneFields, "project_id" | "title">;
      project_entries: Table<ProjectEntryFields, "project_id" | "kind" | "title", "search_document">;
      project_activity: {
        Row: { id: string; user_id: string; project_id: string; event: string; created_at: string };
        Insert: never; Update: never; Relationships: [];
      };
      recordings: Table<{
        title: string; storage_path: string; mime_type: string; bytes: number; duration_ms: number; status: Recording["status"];
        transcription_status: Recording["transcriptionStatus"]; transcription_lease_until: string | null;
        transcription_languages: string[];
      }, "title" | "mime_type" | "bytes" | "duration_ms", "storage_path">;
      transcripts: Table<{ recording_id: string; content: string }, "recording_id">;
      user_settings: Table<{ theme: ThemePreference | null; time_zone: string | null }>;
    };
    Views: Record<never, never>;
    Functions: {
      apply_project_template: { Args: { p_project: string; p_template: string }; Returns: boolean };
      project_workspace_summary: { Args: { p_project: string }; Returns: ProjectWorkspaceSummary | null };
      project_milestone_progress: { Args: { p_project: string }; Returns: { completed: number; total: number }[] };
      search_workspace_projects: {
        Args: { p_query: string };
        Returns: (ProjectOption & Pick<ProjectFields, "working_name" | "industry">)[];
      };
      claim_recording_transcription: { Args: { p_recording_id: string }; Returns: string | null };
      finish_recording_transcription: {
        Args: { p_recording_id: string; p_lease_until: string; p_content: string | null; p_languages: string[] };
        Returns: boolean;
      };
    };
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
};

export type Row<Name extends keyof Database["public"]["Tables"]> = Database["public"]["Tables"][Name]["Row"];
export type Update<Name extends keyof Database["public"]["Tables"]> = Database["public"]["Tables"][Name]["Update"];
