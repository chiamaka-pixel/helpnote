# Phased implementation roadmap

Complexity is relative engineering effort and uncertainty. Each phase has independently reviewable slices. Start with the smallest compatible schema and two working paths rather than prebuilding later modules.

| Phase | Delivery order and dependencies | Complexity | Minimum acceptance |
| --- | --- | --- | --- |
| 1.0 baseline | Tag, fixture, release evidence and rollback path | Low | Existing routes and user data contract covered by reproducible checks. |
| 2.0A Projects foundation | Add safe project lifecycle, archive and paginated list/detail. Keep all existing project IDs and note/task links. | Medium | Upgrade a seeded v1 DB in place. Create, edit, archive and restore through the UI. History and old deep links survive, owner isolation passes, and unknown progress is explicit. |
| 2.0B Project management | Milestones, canonical tasks/Kanban, documentation links, typed resources, manual repository links; then individual research, engineering, journal, bug and commercial views. | High | Canonical tasks work across views, milestones use real completion, typed links and pagination tested. Owner approves inventory mapping; dry-run and repeat import are duplicate-safe. |
| 2.1 Personal organization | Dashboard section preferences, quick capture and reuse of canonical tasks, planner/calendar, reminders, shifts, goals/habits and review. | High | Capture retry preserves data, schedule boundaries tested, reminders show correct local date, and summaries match persisted evidence. |
| 2.2 Developer and education | Stack and skills, snippets, course/academic workflows, SIWES and learning. | High | Shared skills connect to projects and learning, academic tasks match planner records, exports scope a selected logbook. |
| 2.3 Career | Profile, versioned CV/letter snapshots, ATS-friendly PDF, job tracker, private portfolio. | High | Upstream edits preserve submitted versions; text-selectable export includes only chosen content. |
| 2.4 Freelance | Client/project links, proposals/quotes, time, invoices and payment allocations after approved money rules. | Very high | Issued numbers unique under concurrency, immutable snapshots, balances reconcile, PDFs exclude unrelated client data. |
| 2.5 Finance and integrations | Personal/product/engagement ledgers and reporting, export/restore, optional sync and notification experiments after feasibility approval. | Very high | Reports reconcile to exact currency-tagged entries; choose migration/export/retention policy and keep core workflows functional without integrations. |

**First implementation task after approval:** Create a disposable v1 upgrade fixture and one additive Projects migration design/implementation slice. Then build Projects list and detail with safe archive/restore through the existing authenticated shell. Preserve v1 data and route compatibility. Defer inventory insertion, board, GitHub synchronization and hosting changes until their own gates pass.

Every slice requires automated tests and release gates in [Migration and testing](MIGRATION_AND_TESTING_PLAN.md). Preview deployments and production release require owner authorization, with a commercial hosting decision before operational freelance/finance use.
