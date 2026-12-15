# Database design

[Projects 2.0A](PROJECTS_FOUNDATION.md) records the implemented project fields and compatibility rules. The remaining entries below are the planning baseline and subsequent proposals.

## Existing schema from migrations

| Table | Relationships and invariants |
| --- | --- |
| `profiles`, `user_settings` | One row per auth user by unique `user_id`. Settings hold theme and timezone. |
| `categories`, `projects` | Owner-scoped keys. Category name unique within owner. Project status checked against three legacy values. |
| `notes` | Owner-qualified category and project FKs clear only the link on deletion. Includes Tiptap JSON, plain text, pin flag, revision and save token. |
| `tasks` | Owner-qualified optional project FK clears only the link. Title, description, date-only due date, three priorities and two states. |
| `recordings`, `transcripts` | Unique generated owner/recording path, constrained type and size, upload state. One transcript per owner/recording and cascades with recording deletion. Separate migration adds transcription claims and languages. |

All eight tables enable RLS and grant CRUD to authenticated clients subject to UUID ownership and boolean owner claim. Updated-at and note revision triggers exist. Current indexes cover note recency/category/project, task due/status/project and project/audio recency. The private `voice-recordings` bucket restricts owner/path, MIME, upload size and pending recording state. Object updates are denied by its policy. See `supabase/migrations/` for live SQL intent.

## Proposed schema by dependency

Defaults for new owner records are UUID PK, `user_id` referencing auth users, `unique(user_id,id)`, UTC `created_at`/`updated_at` and explicit RLS and grants. Use composite owner FKs for each owner resource and index FK lookup order from the child's side. Prefer `date` for all-day deadlines and `timestamptz` for instants. Add `archived_at` to long-lived records whose relations must survive. Keep issued documents under restrictive deletion. Join tables use composite uniqueness plus indexes in both lookup directions when needed.

| Slice | Entities and relationships | Constraints and indexes |
| --- | --- | --- |
| Projects | Extend `projects` with type, category, priority, lifecycle, commercial status, working name, dates, objectives and archive. Add `project_milestones`, project document-to-note links, external resources/repositories, then journal, bugs, decisions and releases as screens land. | Owner/project/date or status indexes, bounded title, end >= start, stable optional inventory key unique per owner. Project archive retains identifiers. Milestones own an explicit project and are referenced by tasks in the same project. |
| Tasks and links | Extend existing tasks with optional parent, milestone, due instant only where needed and board position. Add typed recording and note links for additional contexts. | Owner/project composite milestone FK, no self-parent, enforce acyclic dependency/parent edges in a serialized transaction. Per-column ordering with deterministic ID tie-break. Dual-read legacy completion during transition. |
| Capture and planner | `capture_items` state with typed nullable source FKs and explicitly modeled destinations; `reminders`, `reminder_occurrences`, `shifts`, `goals`, `habits` and per-day completions. Reuse notes for journal and tasks for lists when suitable. | Checked exactly-one source where required, nullable explicit destination during draft. Atomic process/idempotency, unique occurrence per logical slot and completion per habit/local day. Due/state indexes. |
| Developer/Education | `technologies`, `skills`, project-skill/technology joins, `snippets`, academic sessions/semesters/courses, study activities, placements and course-note/task joins. | Stable names/codes per relevant scope, controlled difficulty and dated events. Links use owner FKs. Track outcomes as entered evidence. |
| Career | Professional profile, employment, education credentials, certifications, CVs with immutable revision snapshots, cover letters, applications and portfolio entries referencing projects. | Unique CV revision per CV, explicit order/visibility, snapshot format version. Applications reference the exact submitted revision with deletion restricted. |
| Freelance/Finance | Clients, engagements linked to projects, deliverables, time entries, document versions and lines, payment allocations, accounts/categories and ledger entries. | Unique document series/number per owner, currency agreement, checked nonnegative amounts, one running timer per owner if approved. Atomic issue/allocation. Accounting references restrict deletion. |

No generic `target_type/target_id` relationship for private records. Typed association tables are appropriate when multiple links are needed. For dashboard activity, store only event metadata or read from existing sources. Preserve archive links and define purge eligibility per type. Keep owned storage private with an active object authorization check, signed expiry, validation and orphan reconciliation if new storage is approved. See [migration order](MIGRATION_AND_TESTING_PLAN.md).
