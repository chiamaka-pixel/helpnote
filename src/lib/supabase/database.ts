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

      career_profiles: Table<{
        full_name: string; headline: string; email: string; phone: string;
        location: string; links: string; summary: string;
      }>;
      career_profile_items: Table<{
        kind: "experience" | "education" | "skills" | "projects" | "certifications" | "achievements";
        title: string; organization: string; started_on: string | null; ended_on: string | null;
        description: string; evidence_url: string; archived_at: string | null;
      }, "kind" | "title">;
      career_document_drafts: Table<{
        kind: "cv" | "cover_letter"; title: string; template: "classic" | "modern";
        content: Record<string, string>; archived_at: string | null;
      }, "kind" | "title">;
      career_document_versions: Table<{
        draft_id: string; draft_updated_at: string; kind: "cv" | "cover_letter";
        title: string; template: "classic" | "modern"; content: Record<string, string>;
      }, "draft_id" | "draft_updated_at" | "kind" | "title" | "template" | "content">;
      career_document_submissions: Table<{
        application_id: string; version_id: string; submitted_on: string; notes: string;
      }, "application_id" | "version_id" | "submitted_on">;
      career_events: Table<{
        title: string; event_type: "hackathon" | "conference" | "meetup" | "workshop" | "bootcamp" | "coding_competition" | "startup_event" | "webinar" | "career_fair" | "fellowship" | "mentorship" | "scholarship" | "community_programme" | "other";
        organizer_id: string | null; organizer_name: string; description: string;
        official_url: string; registration_url: string; source_url: string;
        discovered_on: string | null; verified_on: string | null; verification: "unverified" | "owner_verified";
        organizer_status: "unknown" | "announced" | "confirmed" | "postponed" | "cancelled" | "ended";
        participation: "discovered" | "interested" | "preparing" | "applied" | "registered" | "accepted" | "waitlisted" | "attended" | "not_attended" | "rejected" | "cancelled";
        registration_status: "unknown" | "open" | "closed" | "application_required" | "invitation_only";
        country: string; state_region: string; city: string; venue: string;
        event_format: "unknown" | "physical" | "virtual" | "hybrid"; time_zone: string;
        starts_on: string | null; ends_on: string | null; starts_time: string | null; ends_time: string | null;
        registration_deadline: string | null; submission_deadline: string | null;
        eligibility: string; skills_stack: string; tags: string; participation_mode: "unknown" | "individual" | "team" | "either"; team_size: string;
        price_kind: "unknown" | "free" | "paid"; ticket_cost: number | null; transport_cost: number | null; other_cost: number | null; currency: string;
        confirmation: string; project_id: string | null; team_name: string; challenge: string; requirements: string; project_idea: string; pitch_notes: string;
        repository_url: string; demo_url: string; submission_url: string; outcome: string; prize_details: string; certificate_details: string;
        notes: string; resources: string; review: string; next_actions: string; archived_at: string | null;
      }, "title">;
      career_event_history: Table<{ event_id: string; from_status: string | null; to_status: string }, "event_id" | "to_status">;
      career_event_members: Table<{ event_id: string; contact_id: string; team_role: string; responsibilities: string; archived_at: string | null }, "event_id" | "contact_id">;
      career_event_tasks: Table<{ event_id: string; task_id: string; purpose: "registration" | "attendance" | "submission" }, "event_id" | "task_id" | "purpose">;
      career_event_sources: Table<{ name: string; url: string; category: string; region: string; last_checked_on: string | null; notes: string; archived_at: string | null }, "name" | "url">;
      education_terms: Table<{ institution: string; academic_session: string; term_name: string; level_name: string; starts_on: string|null; ends_on: string|null; status: "planned"|"active"|"completed"; notes: string; archived_at: string|null }, "institution"|"academic_session"|"term_name">;
      education_courses: Table<{term_id:string;code:string;title:string;description:string;lecturer:string;credits:number|null;timetable:string;result:string;resources:string;archived_at:string|null}, "term_id"|"code"|"title">;
      education_activities: Table<{course_id:string|null;project_id:string|null;note_id:string|null;task_id:string|null;kind:"assignment"|"exam"|"class"|"study"|"revision"|"quiz";title:string;scheduled_on:string|null;due_on:string|null;starts_time:string|null;ends_time:string|null;time_zone:string;status:"planned"|"in_progress"|"completed"|"cancelled";instructions:string;result:string;resources:string;archived_at:string|null}, "title">;
      education_placements: Table<{application_id:string|null;organization_id:string|null;industry_supervisor_id:string|null;university_supervisor_id:string|null;project_id:string|null;title:string;institution:string;organization_name:string;role_name:string;location:string;status:"planned"|"active"|"paused"|"completed"|"withdrawn";starts_on:string|null;ends_on:string|null;objectives:string;duties:string;university_requirements:string;letters_confirmation:string;report_notes:string;certificate_details:string;archived_at:string|null}, "title">;
      education_logbook: Table<{placement_id:string;note_id:string|null;kind:"daily"|"weekly"|"final";entry_date:string;period_end:string|null;title:string;hours:number|null;activities:string;skills_learned:string;challenges:string;supervisor_feedback:string;evidence:string;next_steps:string;archived_at:string|null}, "placement_id"|"entry_date"|"title">;
      developer_learning: Table<{skill_id:string|null;course_id:string|null;project_id:string|null;note_id:string|null;title:string;kind:"roadmap"|"study_session"|"exercise"|"challenge"|"quiz"|"resource"|"skill_review";category:string;level:"unassessed"|"beginner"|"intermediate"|"advanced";status:"planned"|"in_progress"|"completed"|"paused";starts_on:string|null;target_on:string|null;practiced_on:string|null;minutes:number|null;objectives:string;resources:string;exercise:string;results:string;evidence_url:string;review_notes:string;archived_at:string|null}, "title">;
      developer_snippets: Table<{project_id:string|null;skill_id:string|null;note_id:string|null;kind:"snippet"|"command"|"reference";title:string;language:string;code:string;explanation:string;tags:string;source_url:string;archived_at:string|null}, "title">;
      freelance_clients: Table<{title:string;organization_id:string|null;contact_id:string|null;note_id:string|null;status:"prospect"|"active"|"past"|"inactive";source:string;industry:string;services:string;notes:string;archived_at:string|null}, "title">;
      freelance_engagements: Table<{client_id:string;project_id:string|null;note_id:string|null;title:string;status:"enquiry"|"discovery"|"proposal"|"negotiation"|"accepted"|"in_progress"|"delivered"|"completed"|"paused"|"declined"|"cancelled";service_type:"custom_software"|"website"|"ecommerce"|"automation"|"maintenance"|"consulting"|"software_sale"|"other";received_on:string|null;starts_on:string|null;target_on:string|null;delivered_on:string|null;currency:"NGN"|"USD"|"EUR"|"GBP";estimate_minor:number|null;brief:string;scope:string;exclusions:string;acceptance_criteria:string;handover:string;support_terms:string;next_steps:string;archived_at:string|null}, "client_id"|"title">;
      freelance_documents: Table<{engagement_id:string;title:string;kind:"proposal"|"quotation"|"agreement";status:"draft"|"sent"|"accepted"|"declined"|"superseded";reference_label:string;prepared_by:string;recipient:string;prepared_on:string|null;valid_until:string|null;currency:"NGN"|"USD"|"EUR"|"GBP";amount_minor:number|null;summary:string;deliverables:string;timeline:string;payment_terms:string;conditions:string;status_on:string|null;status_evidence:string;archived_at:string|null}, "engagement_id"|"title"|"recipient">;
      freelance_activities: Table<{client_id:string;engagement_id:string|null;task_id:string|null;note_id:string|null;title:string;kind:"enquiry"|"call"|"email"|"meeting"|"follow_up"|"change_request"|"delivery"|"support"|"feedback";status:"planned"|"done"|"cancelled";occurred_on:string|null;due_on:string|null;details:string;outcome:string;archived_at:string|null}, "client_id"|"title">;
      finance_invoices: Table<{engagement_id:string|null;source_document_id:string|null;title:string;issuer:string;recipient:string;issuer_details:string;recipient_details:string;currency:"NGN"|"USD"|"EUR"|"GBP";items:{description:string;quantity:number;unit_minor:number}[];total_minor:number;state:"draft"|"issued"|"void";invoice_number:string|null;issued_on:string|null;due_on:string|null;terms:string;notes:string;void_reason:string;reminder_task_id:string|null;archived_at:string|null}, "title"|"issuer"|"recipient"|"items", "total_minor"|"state"|"invoice_number"|"issued_on"|"void_reason"|"reminder_task_id">;
      finance_invoice_payments: Table<{invoice_id:string;finance_entry_id:string;linked_at:string;unlinked_at:string|null}, "invoice_id"|"finance_entry_id">;
      finance_invoice_counters: {Row:{user_id:string;last_number:number};Insert:never;Update:never;Relationships:[]};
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
      helpnote_integration_search: { Args:{p_query:string;p_scope:string};Returns:{group_key:string;record_kind:string;record_id:string;title:string;detail:string}[] };
      helpnote_integration_dates: { Args:{p_from:string;p_through:string;p_zone:string};Returns:{record_kind:string;record_id:string;title:string;day:string;label:string}[] };
      helpnote_integration_summary: { Args:Record<never,never>;Returns:{metric:string;value:number}[] };

      issue_finance_invoice: { Args:{p_invoice:string;p_version:string;p_issued:string};Returns:string };
      link_finance_invoice_payment: { Args:{p_invoice:string;p_entry:string};Returns:string };
      record_finance_invoice_payment: { Args:{p_invoice:string;p_request:string;p_amount:number;p_received:string;p_reference:string};Returns:string };
      unlink_finance_invoice_payment: { Args:{p_invoice:string;p_payment:string};Returns:string };
      void_finance_invoice: { Args:{p_invoice:string;p_version:string;p_reason:string};Returns:string };
      sync_finance_invoice_reminder: { Args:{p_invoice:string};Returns:string };
      finance_invoice_snapshot: { Args:{p_invoice:string};Returns:{paid_minor:string;balance_minor:string;receipt_count:number;receipts:{payment_id:string;ledger_id:string;title:string;amount_minor:string;currency:string;entry_date:string;memo:string}[]} };
      finance_advanced_report: { Args:{p_from:string;p_through:string;p_today:string};Returns:{currency:string;income_minor:string;expense_minor:string;net_minor:string;billed_minor:string;paid_minor:string;outstanding_minor:string;overdue_minor:string;unpaid_count:number}[] };

      sync_freelance_activity_task: { Args: { p_activity: string }; Returns: string };
      sync_education_activity_task: { Args: { p_activity: string }; Returns: string };
      sync_career_event_task: { Args: { p_event: string; p_purpose: string }; Returns: string };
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
