# Projects foundation · 2.0A

## Production compatibility

The v1 schema stores project ID, owner, title, description, a three-value legacy status, and creation/update timestamps. Notes and tasks reference the existing owner-qualified project ID.

Migration [20261213000500](../../supabase/migrations/20261213000500_projects_foundation.sql) adds nullable working name, project type, industry, development status, commercial status, priority, start/target dates and archive timestamp. A generated text vector indexes the title, working name, industry and first 16,000 description characters. Check constraints enforce the new vocabularies, maximum working name/industry lengths, and date order. The migration adds a GIN search index and partial owner/update indexes for active and archived lists. It leaves the original fields, RLS policies, timestamps and FKs available to v1. No data backfill is necessary. Existing records display their preserved legacy status until the owner chooses a development stage.

New explicit stages project back to the legacy status for old clients and Overview. Paused maps to On hold, completed and deployed map to Completed, and other explicit stages map to Active. Clearing the newer status preserves the legacy status. Commercial readiness is independently nullable and never derives from development. The archive timestamp is separate from both. The **Active** Projects view means unarchived and can contain completed projects. Overview retains the v1 definition of active work and excludes archived records.

## Routes and data access

- `/projects` queries 12 rows at a time with a one-row lookahead. The URL carries text search, filters, view, page and sort. A stable ID breaks sort ties. Like other offset lists, concurrent inserts or sorting-field changes can shift page boundaries.
- `/projects/new` and `/projects/[id]` provide creation, detail and URL-addressable editing. Legacy `/projects?id=…` and `/projects?new=1` redirect to their corresponding routes.
- Requests use the session's Supabase identity and explicit owner filtering. Validated server actions use a stable creation ID for retries and check the project update timestamp before editing or changing the archive state. No permanent deletion control exists in this phase. Existing RLS grants remain compatible with v1.
- Archive/restore require confirmation and preserve IDs, lifecycle fields, notes and tasks. Linked items stay accessible. Notes, Tasks and Scanner still offer project associations and label archived projects. These routes load only their project selector options. The shell has no project collection. The dashboard fetches at most three projects and the active count.
- Projects list search uses indexed PostgreSQL token-prefix matching. Global project search preserves v1 case-insensitive substring matching, including partial words, through an owner-scoped security-invoker function. It includes archived projects with a label and caps returned project matches at 20. Benchmark this owner-scoped scan before expanding global search to other modules.
- Project progress displays **Not measured**. The linked task completion count remains independent. 2.0B should use equal weighting across included milestones, excluding archived and canceled requirements, with no measured result when the denominator is zero. Full roadmap and resource types are deferred.

## Rehearsal

Install dependencies and place PostgreSQL 18 command-line tools on PATH. Tests need an unused loopback port 55442 and create a fresh ignored cluster directory in `out/`. The script strips inherited PostgreSQL settings and connects only to the isolated local cluster.

```sh
node scripts/test-projects-upgrade.mjs --baseline-only
node scripts/test-projects-upgrade.mjs
npm run typecheck
npm run lint
npm test
npm run build
```

The baseline applies the four v1 migrations, seeds synthetic owner, projects, notes, tasks, categories, recordings, transcripts, audio object metadata and settings, then runs the legacy SQL suites. The upgrade compares all v1 fields against the before snapshot, verifies lifecycle mutations, constraints, RLS and links, then reruns the legacy suites. The local fixture supplies the minimal Auth/Storage SQL surfaces and exercises PostgreSQL RLS. It does not run a full Supabase deployment. Screenshots and browser verification use a loopback test adapter and synthetic data. Groq and recovery delivery require service-specific testing outside this local fixture.

Local release evidence includes 18 passing Node tests, TypeScript, ESLint and a production build. PostgreSQL 18 passed the populated v1 baseline and additive upgrade. Edge exercised project persistence against that PostgreSQL fixture through a loopback REST adapter, with synthetic Auth sessions. It covered directory pagination and filtering, create/edit/reload, stale-edit rejection, legacy descriptions, archive/restore, linked records, global search, and desktop and mobile layouts. The regression fixture used mocked Auth/Storage/Groq for recording and recovery behavior, and ran real browser OCR and PDF.js text extraction. Screenshots are in the ignored `out/projects-2.0a/` directory.

## Release and rollback

Apply only after authorized local and isolated Supabase rehearsal, migration history verification, backup and owner approval. PostgreSQL builds the stored generated vector for existing rows and creates indexes during the migration. Measure lock and build time against a representative isolated dataset before scheduling a hosted rollout. Treat the migration and application deployment as separate steps. The app requires the migration first.

An application rollback to v1 can leave the additive schema in place. Existing owner records and relationships remain readable. The old interface does not know about archives and can show archived rows. For production rollback, inform the owner of that behavioral difference and prefer a forward fix if archive visibility matters. Do not drop new fields as a rollback shortcut. Preserve v2 metadata with backups and repair forward using the approved [migration and recovery plan](MIGRATION_AND_TESTING_PLAN.md).
