# HelpNote architecture

HelpNote uses the Next.js App Router under `src/app`. The existing workspace shell and feature views share a React provider. Request-scoped server reads populate this provider, and browser mutations use Supabase with the signed-in user's session and the publishable key. The app keeps the existing Tiptap editor, MediaRecorder hook, appearance script and responsive layouts.

## Authentication

The Supabase browser and server clients live under `src/lib/supabase`. Next.js `src/proxy.ts` verifies token claims on workspace requests, refreshes SSR cookies and propagates refresh headers to the final response. Private responses use `Cache-Control: private, no-store`. The workspace layout calls `getUser()` before fetching data and requires the admin-managed `app_metadata.helpnote_owner` flag. Sign-in and sign-out write cookies through server actions. Password recovery uses Supabase PKCE and a short-lived cookie scoped to the verified owner. [Supabase SSR guide](https://supabase.com/docs/guides/auth/server-side/creating-a-client)

The database and Storage authorize every operation independently of the UI using the verified JWT. They require both the owner claim and the matching Auth user ID. If an administrator removes the owner marker, server validation rejects fresh workspace reads. Existing claims continue to carry the previous marker until token expiry or refresh. Keep Auth token lifetime and access revocation in mind when changing owner access.

## Schema

All workspace tables use UUID primary keys, an authenticated `user_id` foreign key to `auth.users`, and created and updated timestamps.

| Table | Data and relationships |
| --- | --- |
| `profiles` | One workspace identity per Auth user |
| `categories` | Owner-scoped category names. Personal, Work and Ideas are materialized when selected |
| `notes` | Title, original Tiptap JSON document, searchable plain text, pin flag, revision and optional category and project |
| `tasks` | Title, optional due date and project, validated priority, open/completed status |
| `projects` | Title, description and validated Active, On hold and Completed statuses |
| `recordings` | Audio MIME type, bytes, duration, upload state and generated `user_id/recording_id` Storage path |
| `transcripts` | Editable text with one transcript per owner and recording |
| `user_settings` | One row per owner with theme and optional time zone |

Composite foreign keys include `user_id` to reject cross-owner references. Removing a project or category clears the corresponding optional links. Deleting a recording cascades to its transcript. Deleting an Auth user cascades through relational data. Delete owned audio through the Storage API before removing the Auth user, because database cascades do not remove stored audio bytes.

Each table grants SELECT, INSERT, UPDATE and DELETE to the authenticated role and uses separate RLS policies for each operation. UPDATE checks both the existing and proposed owner. Trigger functions run with invoker privileges, have a fixed search path, and have no direct execute grants to application roles. [Supabase RLS guide](https://supabase.com/docs/guides/database/postgres/row-level-security)

## Persistence and audio

The server loads authenticated, paginated collections. Global search filters saved titles and text from that owner-scoped snapshot. Notes keep checklist attributes inside the original Tiptap JSON document and save a separate plain-text search field. The client debounces changes and serializes writes per item. Notes use a revision check to reject edits based on an old version, and a save token lets a retry recognize a write whose response was lost. Navigation within the workspace retains the current draft. A page exit prompts while writes are pending or failed.

The private `voice-recordings` bucket accepts WebM, MP4 and Ogg audio up to 25 MiB. Restrictive Storage policies enforce both object ownership and the user path and require a pending recording row before upload. The upload policy locks that row while authorizing the object insert. Playback and downloading use expiring signed URLs. These URLs grant temporary access to whoever holds them. Uploads retain the source in the browser while recovery is possible. An interrupted upload with no stored object and no remaining local audio must be deleted and recorded again. Deletion marks the recording first, removes the Storage object through its API, then removes the metadata. The intermediate state can be retried after reload. Manual transcript editing is supported. [Supabase Storage access control](https://supabase.com/docs/guides/storage/security/access-control)

The transcription route runs only on an explicit owner request. It claims the ready recording through an owner-scoped database lease before downloading the private object. A server-only provider adapter uploads the file bytes directly to Groq using the existing OpenAI-compatible SDK. Groq defaults to `whisper-large-v3-turbo` with automatic language detection and a 25 MB upload cap. The request contains the audio file and the configured model. Provider selection is explicit and a failure requires a user-initiated retry. [Groq speech-to-text](https://console.groq.com/docs/speech-to-text) · [Groq rate limits](https://console.groq.com/docs/rate-limits)

The existing completion transaction stores transcript text and detected languages while preserving manual text saved during processing. An interrupted worker's lease expires after five minutes. The Voice Notes panel reads provider availability from the authenticated status endpoint and identifies the receiving provider before transcription.

Store only the public Supabase URL and publishable key in browser-visible environment variables. Keep credentials, session cookies, signed URLs, note content, transcripts and raw audio out of logs. Use separate projects or environments for development and production.

## Document Scanner

The authenticated `/scanner` route keeps the source file, PDF password, preview, and unsaved edits in browser memory. It validates signatures, limits images before decoding, and opens PDFs in a self-hosted PDF.js worker. The extraction loop handles selected pages in order. Selectable text comes from PDF.js. Pages without usable text are rendered at bounded dimensions and passed to a single English Tesseract worker per extraction. The browser terminates the worker when the extraction finishes, is cancelled, or the route is closed. The PDF worker stays available for previews and is released when the file is removed, replaced, or the scanner closes.

The asset preparation script copies the pinned workers, WebAssembly, PDF resources and English model from npm packages at build time. The browser loads these assets from the application origin on demand. The first OCR run fetches the English model and one browser-compatible core, around 7 MB before HTTP compression. The original file never goes through an upload or a server action. Limits and preview size bounds are in the scanner source.

Creating a note uses the existing note insert flow. Appending preserves the prior Tiptap blocks and plain text, and uses the same optimistic revision check and save token as note autosave. Saving updates the searchable note snapshot. Existing note, category and project policies continue to enforce ownership.
