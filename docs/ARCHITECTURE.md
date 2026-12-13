# HelpNote architecture

## Foundation

Next.js App Router under `src/app` owns routing, layouts and global CSS. TypeScript uses strict mode and the `@/*` alias resolves to `src/*`. Tailwind CSS 4 uses the Turbopack loader in `next.config.ts` and the CSS import in `src/app/globals.css`. Cache Components and Partial Prefetching are enabled in the existing configuration. ESLint uses Next.js's Core Web Vitals and TypeScript flat configurations.

| Path | Ownership |
| --- | --- |
| `src/app/` | Route entry points, route layouts, global styles and HTTP handlers |
| `src/features/auth/`, `dashboard/`, `notes/`, `tasks/`, `projects/`, `recordings/`, `search/`, `settings/` under `src/features/` | Domain UI, Zod schemas, operations and queries grouped by product area |
| `src/components/` | Shared UI and layout primitives |
| `src/lib/` | Shared infrastructure, including future Supabase clients, environment validation and server-only integrations |
| `public/` | Public static assets |
| `supabase/migrations/` | Planned version-controlled database and Storage policy migrations |
| `docs/` | Product and engineering decisions |

Route entry points compose features. A feature can consume shared UI and infrastructure. Keep shared modules independent of features. Compose cross-feature views from explicit feature entry points and avoid circular imports. Keep domain types with their owning feature and generate database types from migrations when Supabase is introduced.

## Planned runtime and data access

Vercel hosts the application. Supabase provides Auth, PostgreSQL and private object Storage. Use Server Components for reads by default and Client Components for Tiptap, MediaRecorder and interactive UI. Use Server Actions for form mutations and Route Handlers where an HTTP interface is needed. Parse untrusted input with Zod at the server boundary. Keep authenticated reads request-scoped and separate from public shells and shared caches.

Provision one Supabase Auth owner and disable public sign-up. Use cookie-backed Supabase SSR sessions. Verify the authenticated identity and owner access server-side before protected reads, actions and handlers. Use scoped clients with the user's session and publishable key. Enable PostgreSQL RLS on every exposed workspace table, with ownership checks against `auth.uid()` for reads and mutations, including write checks for inserts and updates. Use Storage policies for owner-scoped access to private audio objects. [Supabase SSR guide](https://supabase.com/docs/guides/auth/server-side/creating-a-client) · [Supabase RLS guide](https://supabase.com/docs/guides/database/postgres/row-level-security)

| Data | Planned representation |
| --- | --- |
| Notes | Owner-scoped rows with a title, Tiptap JSON document, plain text for indexing and optional project |
| Tasks | Owner-scoped rows with title, completion state, due date and optional project |
| Projects | Owner-scoped rows with title, description and archive state |
| Recordings | Owner-scoped metadata, private object key, transcript and transcription status |
| Settings | Owner-scoped preferences such as time zone |

Model project associations so a row cannot reference another owner's project. Keep migrations repeatable and test access with the owner, an unrelated authenticated account and an unauthenticated request. Index searchable text and titles in PostgreSQL. Search runs with the user's permissions and returns only accessible records.

## Audio and transcription

Capture audio in the browser with MediaRecorder using a supported format. Store audio privately in Supabase Storage, then submit the authorized recording ID to the server for transcription. The server validates ownership, size and format, reads the object and calls OpenAI using the server-only credential. Persist status, transcript and safe failure details. Make retries idempotent so repeated submissions do not duplicate transcription work. Verify file limits, deployment execution limits and the supported model when implementing this feature. [OpenAI file transcription guide](https://developers.openai.com/api/docs/guides/speech-to-text)

Logs may include operation identifiers and status. Keep credentials, session cookies, note content, transcripts and raw audio out of logs. Use distinct environment settings for development, preview and production.
