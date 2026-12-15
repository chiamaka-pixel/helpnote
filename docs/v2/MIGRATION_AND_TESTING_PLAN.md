# Migration and testing plan

## Apply in dependency order

1. Freeze a tagged compatibility baseline. Record expected migration versions, row counts, existing constraints, bucket policy and Restore verification. Use v1 schemas and realistic anonymous/owner fixtures. No hosted reads of private records during planning.
2. Add nullable project fields and archive timestamp, validated statuses and owner-scoped keys. Add indexes with reviewed lock strategy. Preserve v1 status/title contracts. Add milestone/resource tables only with their first usable vertical slice.
3. Add task/milestone relationship, order and board behavior. Backfill only proven compatibility fields in bounded idempotent batches; reconcile state changes during the window by dual-write or preserve legacy reads. Never infer dates or commercial status. Constrain backfill results after validation. Roll out project archive before any operation that could remove linked history.
4. Add note, recording and repository associations and indexed search in separate increments. Isolate archive and search semantics and benchmark patterns. Treat owner-approved inventory import as a data operation with dry-run and explicit records, separate from schema migrations.
5. Add capture/outcomes, planner and reminders, then skills and education, career versioning, clients and billing. Financial document issuance depends on signed-off money invariants. Add financial views and ledger after billing source IDs are stable. Add private file/storage or optional dispatch/sync only when their phase is approved.
6. Deploy backward-compatible code only after local old/new client compatibility tests. Release UI in scoped Preview against isolated fixtures, and get owner approval for production. Avoid dropping old columns until one release window, backup verification and rollback rehearsals show no dependency.

## Tests and gates

| Layer | Tests |
| --- | --- |
| Unit | Date/zone rules, recurring shifts, rounding and discount/tax rules, currency serialization, status transitions, progress denominator, parsing and validation. |
| SQL/integration | Fresh migration plus update from populated v1, counts/links and idempotent backfill, concurrency for issuance/capture/milestone edits, owner-scoped FKs, RLS with anonymous, non-owner and both fixture owners, RPC grants and private access. |
| Browser | Sign-in/recovery/owner denial, navigation/deep links, persisted edits moving between views, project archive/restore, responsive width/themes/reduced motion, keyboard and accessibility checks. Retest autosave conflicts, Storage, explicit Groq request/failure path, OCR on supported browsers and search after mutations. |
| Export and scheduling | PDF selectable text, page breaks, CSV formula safety, only selected data and snapshot immutability. Recurrence boundary and simulated clock, restart, timezone and dispatch duplication. |
| Build and release | TypeScript, ESLint, automated suite, clean build, security/advisory checks and migration diff before each phase. Record actual checks, fixtures and open manual verification. Production tests protect real records and require authorization. |

## Recovery

Before any authorized hosted migration, prepare encrypted logical schema/data export plus separately exported Storage files and a manifest of object paths, sizes and checksums. Verify Auth restore expectations, account UUID handling and ownership mapping using current Supabase guidance. Practice restoration into a disposable environment, validate row counts, links, samples and object access, and protect export keys separately. Proposed target is backup before each migration and periodic owner-approved exports with documented retention, recovery point, and restore timing after rehearsal. Free backups exclude stored file bytes even when database metadata is available. [Supabase backup guidance](https://supabase.com/docs/guides/platform/backups)

For an application regression, roll back app deployment while compatible columns remain. For a schema/data issue, pause writes where needed, measure affected rows, use a new forward migration and reconcile. Restore only after confirmed corruption or loss beyond repair, owner approval and a plan to preserve newer legitimate changes.
