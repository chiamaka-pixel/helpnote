# Knowledge Base

Retain rich formatting, note categories, pins, revision-aware autosave, recording playback/download and transcript editing/conversion. Consider tags and note links after establishing typed joins. Archive affects default listing and search, with explicit include-archived behavior. A link to an archived record remains navigable with an archive notice.

Connect notes and recordings to projects, courses, clients and relevant personal contexts. Use existing project FK for a primary note relationship and explicit association tables for additional contexts. Scanner routes can pass a bounded context ID and require ownership before saving reviewed OCR text. Original documents stay local. Explicit later upload requires private validated storage and owner consent.

Replace client snapshot search in stages. Use PostgreSQL weighted GIN full-text indexes for searchable title/body fields and a configurable dictionary, beginning with a language-neutral option. Add indexed trigram matching for workspace name/title substring behavior if benchmarked; define bounded fallback for very short terms. Rank and paginate deterministically. Currency and date filters are typed. Keep project documents, academic notes, snippets and clients subject to authorization. Exclude journal, CV contacts and finance from global search by default, with explicit scope if approved. Avoid sensitive query telemetry or index copies.

Preserve deep links and formats. Provide PDF, Markdown, text, JSON or CSV where meaningful. Protect CSV from formula injection, preserve Unicode and record format versions. Validate results update after a save, archive is respected, owner cross-checks work and the note editor retains rich formatting.
