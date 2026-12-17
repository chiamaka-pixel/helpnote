# Phased implementation roadmap

The approved V2 execution sequence is five autonomous local batches. The historical phase numbers below identify specifications and migration dependencies.

1. Preserve Projects and release-preflight evidence. Implement the approved visual system, workspace shell, capture, calendar, in-app reminders and shared directory.
2. Integrate the Personal workspace with planning, notes and voice, work schedules, routines, habits, goals, journal, shopping and personal finance.
3. Deliver Career & Growth using the approved job, CV, events, education, SIWES, skills and portfolio specifications.
4. Complete Business & Software Studio by integrating Projects, freelance and finance. Keep the reconciled production import under its own approval gate.
5. Exercise complete cross-workspace workflows, owner isolation, release compatibility and recovery.

Continue local work across batch boundaries while separately authorized release operations remain gated. [Implementation checkpoint](IMPLEMENTATION_PROGRESS.md)

Complexity is relative engineering effort and uncertainty. Each phase has independently reviewable slices. Start with the smallest compatible schema and two working paths rather than prebuilding later modules.

| Phase | Delivery order and dependencies | Complexity | Minimum acceptance |
| --- | --- | --- | --- |
| 1.0 baseline | Tag, fixture, release evidence and rollback path | Low | Existing routes and user data contract covered by reproducible checks. |
| 2.0A Projects foundation | Add safe project lifecycle, archive and paginated list/detail. Keep all existing project IDs and note/task links. | Medium | Upgrade a seeded v1 DB in place. Create, edit, archive and restore through the UI. History and old deep links survive, owner isolation passes, and unknown progress is explicit. |
| 2.0B Project management | Milestones, canonical tasks/Kanban, documentation links, typed resources, manual repository links; then individual research, engineering, journal, bug and commercial views. | High | Canonical tasks work across views, milestones use real completion, typed links and pagination tested. Owner approves inventory mapping; dry-run and repeat import are duplicate-safe. |
| 2.0C Portfolio and release review | Local audit and portfolio documentation are complete. Review Projects migration and release evidence. Hosted records, inventory import and deployment have separate approval gates. | Medium | Preserve all 25 approved titles and existing associations. Verify backups, populated compatibility fixtures, release configuration and rollback before any authorized hosted release. |
| 2.1A Shared capture, calendar and reminders | Establish typed capture, canonical task reuse, deadline agenda and in-app reminders. Establish organization and contact IDs for reuse by the first consuming routes. | High | Incomplete capture survives retry, stable links preserve task IDs, duplicate calendar slots are prevented and in-app due states survive reload. |
| 2.1B Job search and outreach | Add editable categories, listings, applications and history, persistent Kanban, organization and contact directories, manual conversations/follow-ups and basic SIWES using shared IDs. | High | Direct and advertised applications, independent outcomes, keyboard moves, duplicate review, timeline and follow-ups pass. |
| 2.1C Events and opportunities | Add manual event capture, registration, calendar and preparation, hackathon project/team links, networking and post-event review, programmes and source directory. | High | Unknown prices and dates remain unknown, contacts and projects are reused and deadlines appear once with correct zones. |
| 2.2 CV Studio and documents | Deliver profile, blank/profile/duplicate CVs, versions/editor/templates, PDF, then editable import, tailoring, letters/messages, private files and submission snapshots. Ship submit associations only when the snapshot contract is available. | High | Selected-only text PDF, editable imports, immutable historical submission and owner-only file access pass. Evaluate DOCX separately. |
| 2.3 Advanced Career and Education | Interviews and assessments, detailed SIWES, skills, development goals and achievements, credentials, selected CV evidence and portfolio connections. | High | Reuse shared Tasks, Projects and credentials. Placement history and logbook export preserve IDs and support scope review. |
| Subsequent Personal, Developer Toolkit and Education | Continue shifts, habits and routines, journaling, weekly review, preferences, snippets, academic workflows and learning. Deliver slices that reuse 2.1A scheduling and 2.3 skills. | High | Canonical tasks and skills work across all relevant views. Review and learning exports use actual data. |
| Subsequent Freelance | Retain clients, proposals/quotes, contracts, engagements, deliverables, time, invoices and payment allocations after approval of money rules. | Very high | Unique issued numbers under concurrency, immutable documents, correct balances and scoped exports. |
| Subsequent Finance and integrations | Retain personal/business/project ledgers, reporting, linked Career expenses, backups and optional sync/notification experiments. | Very high | Exact currency-tagged totals reconcile, estimates stay separate and core use stays independent of integrations. |

The first shared slice starts with a protected Capture Inbox, its canonical note/task processing, a dated agenda and task reminders, and a shared directory. Job and Event features reuse those identifiers and scheduling contracts. Richer recurrence and optional closed-app delivery follow separately within the local roadmap.

Every slice requires automated tests and release gates in [Migration and testing](MIGRATION_AND_TESTING_PLAN.md). Preview deployments and production release require owner authorization, with a commercial hosting decision before operational freelance/finance use.
