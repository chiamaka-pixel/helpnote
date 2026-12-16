import type { JSONContent } from "@tiptap/react";
import type { Recording, Task } from "@/components/workspace/model";
import type { LegacyStatus, ProjectFields, ProjectOption } from "@/features/projects/project-model";
import type { ThemePreference } from "@/lib/appearance";
import type { MilestoneFields } from "@/features/projects/workspace-model";
import type { TaskBoardFields } from "@/features/projects/board-model";
import type { ProjectEntryFields } from "@/features/projects/entry-model";
import type { ProjectWorkspaceSummary } from "@/features/projects/project-summary";
import type { DirectoryFields } from "@/features/career/directory-model";
import type { FinanceCurrency, FinanceDirection, FinanceScope } from "@/features/finance/finance-model";

type Base = { id: string; user_id: string; created_at: string; updated_at: string };
type Table<Columns, Required extends keyof Columns = never, ReadOnly extends keyof Columns = never> = {
  Row: Base & Columns;
  Insert: Partial<Base & Omit<Columns, ReadOnly>> & Pick<Columns, Required>;
  Update: Partial<Base & Omit<Columns, ReadOnly>>;
  Relationships: [];
};

type DirectoryRecord = Table<DirectoryFields & {
  archived_at: string | null; normalized_name: string; normalized_email: string; search_document: string;
}, "name", "normalized_name" | "normalized_email" | "search_document">;

export type Database = {
  public: {
    Tables: {
      profiles: Table<Record<never, never>>;
      job_categories: Table<{
        name: string;
        description: string;
        archived_at: string | null;
      }, "name">;

      job_opportunities: Table<{
        organization_id: string | null;
        contact_id: string | null;
        category_id: string | null;
        title: string;
        company_name: string;
        description: string;
        location: string;
        industry: string;
        employment_type: string;
        seniority: string;
        work_mode: "unspecified" | "onsite" | "remote" | "hybrid";
        requirements: string;
        benefits: string;
        source: string;
        source_url: string;
        application_url: string;
        discovered_on: string | null;
        verified_on: string | null;
        deadline: string | null;
        salary_min: number | null;
        salary_max: number | null;
        currency: string;
        salary_frequency: "unspecified" | "hourly" | "daily" |
          "weekly" | "monthly" | "yearly" | "contract";
        notes: string;
        status: "saved" | "interested" | "not_interested" | "closed";
        archived_at: string | null;
        search_document: string;
      }, "title", "search_document">;

      job_applications: Table<{
        opportunity_id: string | null;
        organization_id: string | null;
        contact_id: string | null;
        category_id: string | null;
        title: string;
        company_name: string;
        method: string;
        reference: string;
        status: "preparing" | "applied" | "awaiting_response" |
          "shortlisted" | "interview" | "assessment" |
          "offer_received" | "accepted" | "employer_rejected" |
          "withdrawn" | "offer_declined" | "position_closed";
        applied_on: string | null;
        response_on: string | null;
        follow_up_on: string | null;
        expected_salary: number | null;
        currency: string;
        notes: string;
        feedback: string;
        archived_at: string | null;
      }, "title">;

      job_application_history: {
        Row: {
          id: string;
          user_id: string;
          application_id: string;
          previous_status: string | null;
          new_status: string;
          created_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };

      job_outreach: Table<{
        application_id: string | null;
        opportunity_id: string | null;
        organization_id: string | null;
        contact_id: string | null;
        subject: string;
        channel: string;
        direction: "outbound" | "inbound";
        message: string;
        outcome: string;
        occurred_on: string;
        follow_up_on: string | null;
        archived_at: string | null;
      }, "subject" | "occurred_on">;

      job_interviews: Table<{
        application_id: string;
        title: string;
        kind: "interview" | "assessment";
        scheduled_at: string | null;
        location: string;
        meeting_url: string;
        status: "scheduled" | "completed" | "cancelled" |
          "rescheduled" | "missed";
        preparation: string;
        feedback: string;
        archived_at: string | null;
      }, "application_id" | "title">;

      organizations: DirectoryRecord;
      professional_contacts: DirectoryRecord;
      contact_affiliations: {
        Row: { user_id: string; contact_id: string; organization_id: string };
        Insert: { user_id?: string; contact_id: string; organization_id: string };
        Update: never;
        Relationships: [];
      };
      categories: Table<{ name: string }, "name">;
      notes: Table<{
        category_id: string | null; project_id: string | null; title: string; document: JSONContent | null;
        plain_text: string; pinned: boolean; revision: number; save_token: string | null;
        note_kind: "note" | "journal" | "shopping_list"; journal_on: string | null;
      }, never, "revision">;
      tasks: Table<TaskBoardFields & {
        recurrence_rule_id: string | null;
        occurrence_on: string | null;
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
      capture_items: Table<{
        title: string; body: string; source_url: string | null; note_id: string | null; task_id: string | null;
        processed_as: "note" | "task" | null; processed_at: string | null; archived_at: string | null;
      }>;
      recordings: Table<{
        title: string; storage_path: string; mime_type: string; bytes: number; duration_ms: number; status: Recording["status"];
        transcription_status: Recording["transcriptionStatus"]; transcription_lease_until: string | null;
        transcription_languages: string[];
      }, "title" | "mime_type" | "bytes" | "duration_ms", "storage_path">;
      transcripts: Table<{ recording_id: string; content: string }, "recording_id">;
      user_settings: Table<{ theme: ThemePreference | null; time_zone: string | null }>;
      personal_habits: Table<{ title: string; starts_on: string; weekdays: number[]; archived_at: string | null }, "title" | "starts_on" | "weekdays">;
      personal_habit_days: {
        Row: { user_id: string; habit_id: string; day: string; outcome: "done" | "skipped"; created_at: string; updated_at: string };
        Insert: { user_id?: string; habit_id: string; day: string; outcome: "done" | "skipped" };
        Update: { outcome?: "done" | "skipped" }; Relationships: [];
      };
      personal_goals: Table<{
        title: string; description: string; success_criteria: string; progress_notes: string;
        status: "active" | "paused" | "completed"; priority: Task["priority"];
        starts_on: string | null; target_on: string | null; completed_on: string | null;
        task_id: string | null; milestone_id: string | null; milestone_project_id: string | null; archived_at: string | null;
      }, "title">;
      finance_entries: Table<{
        scope: FinanceScope; direction: FinanceDirection; title: string; category: string; amount_minor: number;
        currency: FinanceCurrency; entry_date: string; memo: string; archived_at: string | null;
      }, "scope" | "direction" | "title" | "amount_minor" | "currency" | "entry_date">;
      task_recurrence_rules: Table<{
        title: string;
        description: string;
        priority: Task["priority"];
        starts_on: string;
        ends_on: string | null;
        frequency: "daily" | "weekly" | "monthly";
        repeat_interval: number;
        paused_at: string | null;
        archived_at: string | null;
      }, "title" | "starts_on" | "frequency">;

      shift_rotation_rules: Table<{
        title: string;
        time_zone: string;
        starts_at: string;
        ends_at: string | null;
        work_hours: number;
        rest_hours: number;
        paused_at: string | null;
        archived_at: string | null;
      }, "title" | "starts_at" | "work_hours" | "rest_hours">;

      task_recurrence_exceptions: {
        Row: {
          user_id: string;
          rule_id: string;
          occurrence_on: string;
          created_at: string;
        };
        Insert: {
          user_id?: string;
          rule_id: string;
          occurrence_on: string;
        };
        Update: never;
        Relationships: [];
      };

      shift_rotation_exceptions: {
        Row: {
          user_id: string;
          rule_id: string;
          occurrence_at: string;
          created_at: string;
        };
        Insert: {
          user_id?: string;
          rule_id: string;
          occurrence_at: string;
        };
        Update: never;
        Relationships: [];
      };

      calendar_entries: Table<{ title: string; event_date: string }, "title" | "event_date">;
      work_shifts: Table<{
        rotation_rule_id: string | null;
        occurrence_at: string | null;
        title: string; time_zone: string; starts_at: string; ends_at: string; starts_on: string; ends_on: string;
      }, "title" | "time_zone" | "starts_at" | "ends_at", "starts_on" | "ends_on">;
      calendar_task_reminders: {
        Row: {
          user_id: string;
          task_id: string;
          enabled: boolean;
          snoozed_until: string | null;
          snoozed_due_date: string | null;
        };
        Insert: {
          user_id?: string;
          task_id: string;
          enabled?: boolean;
          snoozed_until?: string | null;
          snoozed_due_date?: string | null;
        };
        Update: {
          enabled?: boolean;
          snoozed_until?: string | null;
          snoozed_due_date?: string | null;
        };
        Relationships: [];
      };
      calendar_task_acknowledgments: {
        Row: { user_id: string; task_id: string; due_date: string; acknowledged_at: string };
        Insert: { user_id?: string; task_id: string; due_date: string };
        Update: never; Relationships: [];
      };
    };
    Views: Record<never, never>;
    Functions: {
      finance_month_totals: {
        Args: { p_scope: FinanceScope; p_from: string; p_through: string };
        Returns: { currency: FinanceCurrency; income_minor: string; expense_minor: string }[];
      };
      pending_calendar_task_reminders: {
        Args: { p_through: string };
        Returns: { task_id: string; title: string; due_date: string }[];
      };
      apply_project_template: { Args: { p_project: string; p_template: string }; Returns: boolean };
      project_workspace_summary: { Args: { p_project: string }; Returns: ProjectWorkspaceSummary | null };
      process_capture_item: {
        Args: { p_capture: string; p_kind: "note" | "task"; p_existing?: string };
        Returns: string | null;
      };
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
