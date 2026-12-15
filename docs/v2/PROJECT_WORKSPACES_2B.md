# Detailed project workspaces · 2.0B

## Implementation and migrations

Apply the migrations in order after [Projects 2.0A](PROJECTS_FOUNDATION.md). Existing project, task, note, recording and transcript identifiers are kept. The richer task model uses the existing task table and leaves historical completion timestamps unknown until an actual transition records one.

| Stage | Migration | Behavior |
| --- | --- | --- |
| 2.0B.1 | [00600 Milestones](../../supabase/migrations/20261213000600_project_milestones.sql) | Owner/project milestones support order, criteria, priority, phase, planned dates and explicit completion or reopening. Archive and restore retain IDs. Eligible progress excludes archived and cancelled milestones. Display rounds completed divided by eligible to a whole percent, with both counts. Zero eligible is **Not measured**. |
| 2.0B.2 | [00700 Task board](../../supabase/migrations/20261213000700_project_task_board.sql) | Add milestone, parent and predecessor links, column, order, blocker and completion instant to canonical tasks. Composite FKs reject cross-project links. A serialized recursive check rejects cycles spanning parent and predecessor links. Use the card’s move form to choose a column and position by keyboard or touch. The roadmap has ordered and dated views plus links to each milestone’s filtered board. |
| 2.0B.3 | [00800 Documentation](../../supabase/migrations/20261213000800_project_documentation.sql) | Project briefs, research and requirements use searchable structured entries with optional links to existing rich-text notes. Editing the note opens the existing revision-aware autosave flow. Structured details use explicit saves and optimistic timestamp checks. Research stores provenance and verification status. |
| 2.0B.4 | [00900 Engineering](../../supabase/migrations/20261213000900_project_engineering.sql) | Engineering topics and technical decisions, requirements links, issues and dated journal entries share the documentation workflow. Activity stores event type and timestamps only. Journal entries are authored separately. A requirement linked from a decision is retained through archival. |
| 2.0B.5 | [01000 Commercial and resources](../../supabase/migrations/20261213001000_project_commercial_resources.sql) | Commercial estimates are decimal text with currency and separate from financial records. Owner-scoped resources link notes, tasks, recordings, transcripts and external references. Repository URLs are manually entered and deduplicated. Deployment status and verification dates are owner-entered. |
| 2.0B.6 | [01100 Integration](../../supabase/migrations/20261213001100_project_workspace_integration.sql) | The overview reads actual task counts, deadlines, blockers, issues, recent documentation, repo links and activity. Templates transactionally add editable milestone suggestions once per template and project. The inventory key and guarded apply RPC prepare a later approved import. |

### Compatibility and boundaries

- For historical tasks with no board column, legacy open appears in Backlog and completed in Done. Moving to Done writes legacy completed; moving out writes open. Legacy completion and reopening map to Done and Backlog. Open legacy rows can acquire richer board status without changing IDs. Reassigning a task clears unchanged outgoing associations. If another task or project record still points to it in the old project, the move is rejected until the association is resolved. Task and milestone completion do not change development or commercial readiness.
- One task can have one parent and one predecessor in this release. The board is paged in each of six columns and uses an explicit move form. The timeline orders dated milestones and retains unscheduled ones. Relationship selectors query at most 120 candidates and preserve existing links outside that window. Broader searchable pickers and richer scheduling can follow.
- Notes, including OCR-derived notes, are canonical. An intentional resource link can point to an existing owner note, recording or transcript across project contexts. Task, milestone and decision requirement links remain project-scoped. No originals are copied or uploaded. Engineering technology topics are interim notes and structured text. The future Developer Toolkit can add typed technology associations alongside these entries. Issue release references remain owner-entered text.
- Activity begins with this migration. Notes autosave remains separate from activity history, which records structured entry changes without document content. Repository and deployment metadata do not perform health, ownership or availability checks.

## Export and inventory

The authenticated download endpoint returns Markdown, JSON or CSV for selected sections. CSV accepts milestones, tasks, requirements, issues and resources and guards formula cells. Structured exports exclude archived entries and include text from linked notes only for the selected records. IDs and private media payloads are excluded from the exported document. The endpoint sets private/no-store headers and rejects a section over 200 rows or a payload larger than 2 MB. PDF remains a possible print layout after Markdown export is validated for print; no PDF engine or paid exporter was added.

Generate a dry run from a reviewed owner snapshot of `id`, `title` and optional `inventory_key`:

```sh
node scripts/project-inventory-plan.mjs OWNER_SNAPSHOT.json
```

The script reads the exact 25 names from [PROJECT_INVENTORY.md](PROJECT_INVENTORY.md), performs no writes, and reports create, proposed key link, skip and conflict. Protected SQL revalidates a confirmed match by owner and normalized title, serializes imports per owner, and uses a unique key for retry. An existing keyed record is preserved. New records receive only their title and key. Resolve candidates, approve the individual operations, and use a separately authorized transaction for population. Never pass unapproved or ambiguous proposals to the apply RPC.

## Rehearsal and release

```sh
node scripts/test-projects-upgrade.mjs --baseline-only
node scripts/test-projects-upgrade.mjs
npm run typecheck
npm run lint
npm test
npm run build
```

PostgreSQL 18 and a free loopback port 55442 are required for the disposable fixture. The rehearsal applies v1 to synthetic records, verifies both legacy security suites, upgrades to 2.0A, saves a populated 2.0A snapshot and compares those rows after applying 2.0B. Each stage has a rollback-only SQL suite. The final checks repeat v1 security and storage/transcription invariants. Fixture Auth and Storage implement their SQL boundaries without connecting to a hosted service.

Local verification covered 22 Node tests, TypeScript, ESLint and a production build. Edge exercised the six stages against a loopback adapter with PostgreSQL-backed project data. Screenshots are in the ignored `out/projects-2.0b/` directory. The synthetic inventory snapshot produced 22 proposed creations, one proposed link, one skipped keyed project and one conflict. The dry-run command did not connect to a database.

Browser regressions covered owner sign-in, non-owner rejection, recovery callback, sign-out, note autosave, task completion, project create/edit/archive/restore, global substring search, settings, themes and responsive navigation. Real browser OCR and PDF text extraction used synthetic documents. Microphone, signed playback, upload recovery and Groq rate-limit retry used local fixtures or provider mocks. Hosted recovery delivery, hosted Storage and live Groq were outside this rehearsal.

Before hosted release, rehearse against isolated Supabase with current migration history, verify backups, and measure the locks needed to add task and entry constraints/indexes. Apply schema before application. Roll back application code to a schema-compatible release if needed. Preserve new data during rollback; older UIs show less detail and do not understand every archive state. Use forward-fix migrations for integrity or visibility issues. Perform any owner-authorized import separately after reconciling names and repository evidence.
