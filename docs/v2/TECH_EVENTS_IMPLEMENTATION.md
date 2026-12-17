# Tech Events & Opportunities — local implementation slice

Migration: 20261213002500_career_events.sql. The module is owner-only and part of Career & Growth.

- Save events manually, preserve unknown facts and distinguish organizer, verification and personal participation status. Initial status is discovered, not attended. Changes to participation append database history.
- Filter paginated records, review dates/deadlines in an event agenda, archive/restore.
- Store hackathon preparation, role/requirements/idea, team members via the existing directory, an optional existing Project, registration/submit/demo/repository links, outcomes, verified prize/certificate information, reflections, links and estimates.
- Explicitly create one shared Task per registration deadline, event date or submission deadline. Each new task enables an existing in-app task reminder. Sync updates only an open task's due date. Completed tasks are preserved. Archiving or changing event state does not cancel existing Tasks or reminders; manage those explicitly in Tasks.
- Manual discovery bookmarks; candidate public websites are not verified live event listings. No scraper, paid API, background service or AI provider.
- Cost figures are estimates, never actual finance entries; totals sum known estimates only.
- Current scope: fixed event categories plus freely editable tags; date-only tasks, event-local time display and a chronological agenda (up to 250 records), no automatic timezone conversion. Field-level manual verification is not inferred from URLs. Use Job Tracker for internships. Project/contact pickers show up to 200 records. New or changed profile claims are not automatically copied to a CV. Shared Finance links, typed Notes/recordings/certificates, achievements, event sessions, custom categories, exports, global search and programme-specific learning integration require the subsequent cross-workspace integration pass.

## Local acceptance checklist

1. Create an incomplete event and confirm dates and costs stay unknown.
2. Edit registration deadline, participation independently of organizer status, filter by Nigeria, Lagos, free and status; verify history and archive/restore.
3. Link an existing project and teammate from the directory, add source, idea, outcomes and reflections; reload.
4. Create a registration task, sync twice, confirm exactly one canonical task and reminder. Change deadline and sync; complete task and confirm a subsequent sync leaves it intact.
5. Inspect event agenda and personal Calendar, verify sources and desktop/mobile forms.
6. Rehearse migration and SQL owner isolation using the disposable fixture; never apply to hosted Supabase during this slice.
