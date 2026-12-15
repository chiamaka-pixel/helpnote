# HelpNote

HelpNote is a private, single-owner workspace for rich-text notes, checklists, tasks, projects, voice recordings, transcripts and document scanning. Global search covers saved workspace content. Next.js and React provide the workspace, Supabase handles authentication, PostgreSQL and private audio storage, Groq provides optional transcription, and Tesseract.js and PDF.js process documents in the browser.

The canonical deployment is [helpnote.vercel.app](https://helpnote.vercel.app). Workspace access requires the provisioned owner account.

## Local development

Use Node.js 24 and npm 11. The workspace uses Next.js 16.5.1, React 19.3.1, TypeScript in strict mode and Tailwind CSS 4.3.3 through Turbopack.

From the repository root, run `npm ci` on a fresh checkout. Copy [`.env.example`](.env.example) to `.env.local` if needed.

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project origin, for example `https://<project-ref>.supabase.co`. Omit endpoint paths such as `/rest/v1/`. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key from **Project Settings → API Keys** or the **Connect** dialog |
| `TRANSCRIPTION_PROVIDER` | Server-only provider selection. Defaults to `groq`, the current supported provider. |
| `GROQ_API_KEY` | Optional server-only Groq API key. Use a Groq Free plan project. |
| `GROQ_TRANSCRIPTION_MODEL` | Server-only model selection. Defaults to `whisper-large-v3-turbo`. |
| `HELPNOTE_AUTH_DEBUG` | Optional. Use `1` for sanitized sign-in diagnostics in local development. Leave unset on Vercel. |

Apply the migrations and provision the owner before testing signed-in routes. Then run `npm run dev` and open [localhost:3000/login](http://localhost:3000/login). Microphone capture requires localhost or HTTPS and browser permission. The existing design reference remains available at `/design-system` during development. In Windows PowerShell, use `npm.cmd` if execution policy blocks `npm.ps1`.

## Apply the database migrations

Use the [Supabase migration workflow](https://supabase.com/docs/guides/local-development/database-migrations) from the repository root. Replace `PROJECT_REF` with your project reference. Review the dry run before applying.

```sh
supabase init
supabase login
supabase link --project-ref PROJECT_REF
supabase db push --dry-run --remote
supabase db push --remote
supabase migration list --remote
```

If you use the dashboard, go to **SQL Editor → New query**. For each unapplied migration below, paste its complete contents into a separate query, wrap it in `begin;` and `commit;`, and click **Run**. Apply them in order.

1. [`20261213000100_workspace.sql`](supabase/migrations/20261213000100_workspace.sql) creates tables, indexes, triggers and data policies.
2. [`20261213000200_voice_storage.sql`](supabase/migrations/20261213000200_voice_storage.sql) creates the private bucket and Storage policies.
3. [`20261213000300_task_description.sql`](supabase/migrations/20261213000300_task_description.sql) adds searchable descriptions to tasks and gives existing tasks an empty description.
4. [`20261213000400_recording_transcription.sql`](supabase/migrations/20261213000400_recording_transcription.sql) adds an expiring, owner-scoped transcription claim and stores detected language codes.

If you later adopt the CLI after applying scripts in SQL Editor, use `supabase migration repair VERSION --status applied --remote` for each version you already applied before the next push. If a table or the bucket already exists, inspect its schema and reconcile the migration before proceeding.

## Provision the owner in Supabase

1. Open the project dashboard. Under **Authentication → Sign In / Providers**, enable **Email**, turn off **Allow new users to sign up**, turn off **Allow anonymous sign-ins**, and save. Leave social providers disabled. [Supabase Auth settings](https://supabase.com/docs/guides/auth/general-configuration)
2. Open **Authentication → Users → Add user → Create new user**. Enter the email and password you choose. Enable **Auto Confirm User** if you have verified that you control the address, then create the user. Copy the user's UUID from the Users list.
3. Open **SQL Editor → New query**. Replace `OWNER_USER_UUID` in both statements with that UUID and run the query.

   ```sql
   begin;

   update auth.users
   set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb)
     || '{"helpnote_owner": true}'::jsonb
   where id = 'OWNER_USER_UUID'::uuid
   returning id;

   insert into public.profiles (user_id)
   values ('OWNER_USER_UUID'::uuid)
   on conflict (user_id) do nothing;

   commit;
   ```

4. Open **Authentication → URL Configuration**. Set **Site URL** to the application origin and add the exact callback URL to **Redirect URLs**, such as `http://localhost:3000/auth/recover` for local development. Use the same host when opening the app and requesting recovery, and open the reset link in the initiating browser. Verify email delivery under **Authentication → Emails** and configure a custom SMTP provider there if the project's default delivery does not reach the owner. [Redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls) · [Password recovery](https://supabase.com/docs/guides/auth/passwords)
5. Sign in at `/login` with the owner account. If the account was already signed in before you set its owner marker, sign in again to receive updated claims.

## Verification

Run these commands sequentially so route type generation and build outputs stay separate.

```sh
npm run typecheck
npm run lint
npm test
npm run build
npm start
```

Use a disposable local Supabase stack for the rollback-only [SQL security checks](supabase/tests/workspace_security.sql). From an initialized checkout, run the commands below and replace `LOCAL_DATABASE_URL` with the local database URL from `supabase status`.

```sh
supabase start
supabase db push --local
supabase status
psql LOCAL_DATABASE_URL -v ON_ERROR_STOP=1 -f supabase/tests/workspace_security.sql
psql LOCAL_DATABASE_URL -v ON_ERROR_STOP=1 -f supabase/tests/transcription_security.sql
```

The fixture checks two separately scoped owner identities, an unprovisioned authenticated identity, and the anonymous role.

With a provisioned owner, verify sign-in, reload and sign-out. Create a project, link a note and task, and verify the dashboard after reload. Toggle a checklist item and confirm the note reports **Saved** and reopens with the item checked. Edit the same note in two tabs to verify the stale write is reported. Record, play, download and delete a short audio clip. Save a manual transcript and find it in global search. Check the layouts at narrow and wide widths and switch between both themes. Block a write in browser developer tools to test retry without discarding the edit. Use a disposable test project to verify the live Auth and Storage HTTP APIs across separate accounts.

The hosted migration application, owner provisioning, email delivery and signed-in end-to-end checks require access to the Supabase project.

## Transcribe saved audio

Use a Groq Free plan project and set `GROQ_API_KEY` in `.env.local` or the server environment, then restart HelpNote. Apply the existing transcription migration if it is pending. In **Voice Notes**, select a saved recording and choose **Transcribe audio**. HelpNote uploads that recording from private Storage to Groq and lets the model detect the language. The app limits uploads to 25 MB and lets you retry explicitly after a failure or a rate-limit reset. Groq applies the limits of the account associated with the key. [Groq speech-to-text](https://console.groq.com/docs/speech-to-text) · [Groq rate limits](https://console.groq.com/docs/rate-limits)

Saved transcripts appear in global search and can be edited, copied, downloaded, or converted to regular notes. Manual editing remains available with an empty Groq key.

## Project documentation

- [Product specification](docs/PRODUCT_SPECIFICATION.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Design system](docs/DESIGN_SYSTEM.md)
- [Implementation plan](docs/IMPLEMENTATION_PLAN.md)
- [Production readiness and release checklist](docs/PRODUCTION_READINESS.md)
- [Portfolio description and feature summary](docs/PORTFOLIO.md)

## Document Scanner

Open **Document Scanner** from the workspace, use **Scan document** on Overview, or choose **Import text** in My Notes. Choose a JPEG, PNG, WebP, or PDF, paste a clipboard image, drop a file, or use the camera picker on a supported mobile device. Preview and adjust the document, select PDF pages, then choose **Extract text**. Review the result before copying, downloading a TXT file, creating a note, or appending to an existing note.

Document files and PDF passwords stay in the browser. Only the text you explicitly save is sent to Supabase. English OCR works best on clear printed text. Confidence is an estimate, and handwriting recognition is unreliable. The default limits are 15 MB per file and 20 pages per PDF.

`npm run dev` and `npm run build` automatically copy the locked PDF.js and Tesseract worker, WebAssembly, and English model assets into `public/scanner-assets`. If invoking the Next.js CLI directly, first run `npm run scanner:assets`. Include the full `public` directory with an independently packaged build. The browser fetches these assets from HelpNote on first use. A text-only PDF does not load the OCR model. No OCR service, API key, or migration is required.

## Deploy to Vercel

1. Confirm the repository and intended use qualify for Vercel Hobby if using the free plan. Import the private repository as a Next.js project with the repository root selected. The project pins Node.js 24. Use `npm ci` to install and `npm run build` to build, including OCR asset preparation. Keep Fluid compute enabled for the transcription function. [Vercel Hobby plan](https://vercel.com/docs/plans/hobby) · [Node.js runtimes](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions)
2. Scope the environment variables in the table above to both Production and Preview. Use the Supabase project origin without an API path and the publishable key from the same project. Keep the Groq key server-only and sensitive. Use an isolated Supabase project for previews that need reviewer data access.
3. Verify the four existing migrations, closed registration, owner metadata and private `voice-recordings` bucket. Under **Supabase → Authentication → URL Configuration**, set **Site URL** to `https://helpnote.vercel.app` and add `https://helpnote.vercel.app/auth/recover` under **Redirect URLs**. Add exact preview callback URLs only when needed. Configure SMTP and test delivery from the owner's mailbox. [Supabase redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls) · [SMTP setup](https://supabase.com/docs/guides/auth/auth-smtp)
4. Keep `main` as the Vercel production branch. Test an approved private preview before merging. After the merge, verify that Vercel associates the production deployment with the new `main` commit and run the [release smoke checks](docs/PRODUCTION_READINESS.md) before tagging the release.

### Troubleshooting and limits

- If sign-in is unavailable, check the Supabase project origin, publishable key, and owner metadata. If recovery mail fails, check SMTP delivery, rate limits, and the callback allowlist. Open the link in the browser that requested it.
- Check the `[helpnote] Supabase build environment` line in the Vercel build log. Both flags should be `true`. Set the project origin without an API path and the matching publishable key for the deployment's environment, then start a fresh build so Next.js can include the public configuration in the browser bundle.
- If audio playback fails, use **Retry playback** to obtain a fresh private signed URL. If a save fails while the local recording is still available, retry or download a copy. Transcription accepts up to 25 MB and stops at Groq free-tier limits. [Groq speech to text](https://console.groq.com/docs/speech-to-text) · [Groq rate limits](https://console.groq.com/docs/rate-limits)
- If the scanner cannot start its workers, check that the build ran `scanner:assets` and that the generated resources load from the same origin. Some mobile browsers and small-memory devices need smaller scans. Share only the extracted text you explicitly save as a note.
- The workspace loads an owner-scoped snapshot for cross-collection search and summaries. Initial load increases with the total amount of saved text and notes. See the [privacy and security architecture](docs/ARCHITECTURE.md) for authentication, storage and processing boundaries.
