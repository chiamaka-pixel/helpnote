import type { JSONContent } from "@tiptap/react";
import type { Project, Recording, Task } from "@/components/workspace/model";
import type { ThemePreference } from "@/lib/appearance";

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
      tasks: Table<{
        project_id: string | null; title: string; description: string; due_date: string | null;
        priority: Task["priority"]; status: "open" | "completed";
      }, "title">;
      projects: Table<{ title: string; description: string; status: Project["status"] }, "title">;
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
