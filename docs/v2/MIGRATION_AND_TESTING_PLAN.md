# Migration and testing plan

## Apply in dependency order

1. Freeze a tagged compatibility baseline. Record expected migration versions, row counts, existing constraints, bucket policy and Restore verification. Use v1 schemas and realistic anonymous/owner fixtures. No hosted reads of private records during planning.
2. Add nullable project fields and archive timestamp, validated statuses and owner-scoped keys. Add indexes with reviewed lock strategy. Preserve v1 status/title contracts. Add milestone/resource tables only with their first usable vertical slice.
3. Add task/milestone relationship, order and board behavior. Backfill only proven compatibility fields in bounded idempotent batches; reconcile state changes during the window by dual-write or preserve legacy reads. Never infer dates or commercial status. Constrain backfill results after validation. Roll out project archive before any operation that could remove linked history.
4. Add note, recording and repository associations and indexed search in separate increments. Isolate archive and search semantics and benchmark patterns. Treat owner-approved inventory import as a data operation with dry-run and explicit records, separate from schema migrations.
5. Add shared capture, typed calendar slots and reminders, organizations and contacts alongside their first consuming UI. Add jobs and dated application history, then event/programme specializations. Add immutable document/file versions before submission associations. Integrate detailed Education, skills and assessments as their screens ship. Linked actual expenses require the canonical ledger. Optional dispatch or sync follows separate approval.
6. Deploy backward-compatible code only after local old/new client compatibility tests. Release UI in scoped Preview against isolated fixtures, and get owner approval for production. Avoid dropping old columns until one release window, backup verification and rollback rehearsals show no dependency.

## Tests and gates

| Layer | Tests |
| --- | --- |
| Unit | Date/zone rules, recurring shifts, rounding and discount/tax rules, currency serialization, status transitions, progress denominator, parsing and validation. |
| SQL/integration | Fresh migration plus update from populated v1, counts/links and idempotent backfill, concurrency for issuance/capture/milestone edits, owner-scoped FKs, RLS with anonymous, non-owner and both fixture owners, RPC grants and private access. |
| Browser | Sign-in/recovery/owner denial, navigation/deep links, persisted edits moving between views, project archive/restore, responsive width/themes/reduced motion, keyboard and accessibility checks. Retest autosave conflicts, Storage, explicit Groq request/failure path, OCR on supported browsers and search after mutations. |
| Export and scheduling | PDF selectable text, page breaks, CSV formula safety, only selected data and snapshot immutability. Recurrence boundary and simulated clock, restart, timezone and dispatch duplication. |
| Build and release | TypeScript, ESLint, automated suite, clean build, security/advisory checks and migration diff before each phase. Record actual checks, fixtures and open manual verification. Production tests protect real records and require authorization. |

## Career and Events verification

Extend the populated disposable v1-to-v2 rehearsal through each additive slice. Compare note, task, project, recording and transcript IDs and links. Exercise full Auth and Storage against an isolated Supabase environment before release.

| Phase | Acceptance scenarios |
| --- | --- |
| 2.1A | Incomplete capture, concurrent promotion and retry, canonical task link, timezones, multiple reminder offsets, reschedule/cancel and duplicate suppression. |
| 2.1B | Category archive/restore, opportunity duplicates, direct applications, separate terminal states, persistent accessible board moves, contact reuse and manual follow-up. |
| 2.1C | Registration history and organizer status, unknown dates/prices vs free, calendar/submission changes, reusable contacts, teams/projects/tasks, verified outcomes and linked expense once Finance is available. |
| 2.2 | Profile edits, blank and tailored CV, draft conflicts, editable import, section reorder, page breaks and text PDF, optional DOCX compatibility, private file access and immutable submissions on edit, replacement or retry. |
| 2.3 | One shared placement and application ID, selected logbook export, assessment-to-project link, skill/credential evidence and certificate expiry. |
| Shared | Anonymous, non-owner and cross-owner denial through routes, queries, RLS, RPCs, typed associations, Storage and exports. Test pagination, scoped search, dark/light, mobile/desktop, focus and reduced motion, visible errors, backup restore and existing Groq/OCR regressions. Run TypeScript, ESLint, automated tests and production build at each implementation gate. |

Use synthetic records and screenshots. Cover signature/size bounds, parser limits, overwrite denial, replayed upload finalization, signed URL expiry and export privacy. Record local and hosted checks independently.

## Recovery

Before any authorized hosted migration, prepare encrypted logical schema/data export plus separately exported Storage files and a manifest of object paths, sizes and checksums. Verify Auth restore expectations, account UUID handling and ownership mapping using current Supabase guidance. Practice restoration into a disposable environment, validate row counts, links, samples and object access, and protect export keys separately. Proposed target is backup before each migration and periodic owner-approved exports with documented retention, recovery point, and restore timing after rehearsal. Free backups exclude stored file bytes even when database metadata is available. [Supabase backup guidance](https://supabase.com/docs/guides/platform/backups)

For an application regression, roll back app deployment while compatible columns remain. For a schema/data issue, pause writes where needed, measure affected rows, use a new forward migration and reconcile. Restore only after confirmed corruption or loss beyond repair, owner approval and a plan to preserve newer legitimate changes.
