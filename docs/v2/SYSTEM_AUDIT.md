# System audit

## Baseline and evidence

- Private GitHub repository `chiamaka-pixel/helpnote`. The release tag and cached `origin/main` both resolve to `201a224b`. The existing local `main` is behind and was left in place. Planning branch `feature/product-workspace-v2` starts at the tag. The pre-audit redesign working tree was clean.
- Prior release checks observed eight anonymous workspace redirects, login HTTP 200 and anonymous transcription HTTP 401 on Production. The owner verified sign-in, live OCR and Groq on Preview. This audit used repository source and migrations. Hosted schema state, owner sessions and recovery-email delivery were outside the fresh audit.
- Prior release evidence records production build, typecheck, ESLint, 15 automated tests and an advisory audit. See [v1 production readiness](../PRODUCTION_READINESS.md) for historical browser and SQL fixture results.

| Surface | Confirmed from source | Design implication |
| --- | --- | --- |
| Auth | `src/proxy.ts` checks claims on matched routes. Workspace layout checks live user and owner metadata. Recovery exchanges a PKCE code and requires the bounded owner recovery cookie on reset. | Register future routes under the protected layout, update Proxy coverage, and enforce owner checks independently on server mutations and APIs. |
| Routes | `/`, `/notes`, `/tasks`, `/projects`, `/voice-notes`, `/scanner`, `/search`, `/settings`. Separate login/recovery/reset pages and a recovery callback. Transcription has a dedicated route handler. `/design-system` has no workspace data. | Reuse existing deep links while introducing module landing pages. |
| Layout/data | React shell, shared workspace context and `use-workspace-data.ts` drive direct Supabase browser CRUD under RLS. `loadWorkspace` reads seven collections in parallel, then collects 100-row pages until exhausted. | Initial transfer grows with the entire workspace and failures can block the shell. Keep a small shell and move lists and mutations to domain boundaries incrementally. |
| Notes | Tiptap, categories, pinning, JSON document plus plain text, revision-aware autosave and recovery for invalid editor content. | Reuse note storage and editor for documentation and captures. Retain revision/token behavior and isolate editor loading. |
| Tasks and projects | Tasks have open/completed, priority, description, date-only deadline and nullable project. Projects have title, description and Active/On hold/Completed states. Notes also link to projects. | Extend IDs and relations in place. Introduce lifecycle and measured milestones separately without interpreting legacy status as business readiness. |
| Dashboard/settings | Recent workspace data, counts and quick actions derive from state. Theme and timezone persist. Empty timezone uses browser timezone today. | Use bounded owner-scoped summaries and section preferences. Resolve default timezone migration with the owner. |
| Audio | MediaRecorder, bounded upload, private bucket with recording metadata state, signed playback/download, manual transcripts, owner-scoped transcription claims, Groq adapter and explicit retry. | Preserve across project linking. Existing `openai` npm package is used for Groq protocol compatibility, with no automatic OpenAI service selection. |
| Scanner | PDF.js text/preview and browser Tesseract worker. Extracted text can become or append to a note. Browser documents and PDF passwords stay local. Worker assets generated at build. | Reuse scanner rather than introduce file uploads. Persist destinations explicitly. |
| Search | Client substring filtering over loaded notes, tasks, projects, ready recording titles and saved transcripts. OCR text is searchable after it is saved to a note. | Preserve expected partial matching when moving to indexed search and exclude highly sensitive domains by default. |

## Data and tests to reuse

Reviewed the four migrations from `20261213000100` through `20261213000400`. Base entities, constraints, indexes and storage rules are detailed in [Database design](DATABASE_DESIGN.md). Tests in `tests/` cover scanner, audio file normalization, configuration and transcription behavior. SQL checks in `supabase/tests/` exercise anonymous, owner, second-owner and unprovisioned access in fixtures. Browser coverage documented in the previous release is historical evidence. The next phase should automate compatibility and migration checks before moving application data boundaries.
