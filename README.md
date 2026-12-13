# HelpNote

HelpNote is a private, single-user productivity workspace for rich-text notes, checklists, tasks, projects, voice recordings and manual transcripts. The dashboard and global search use saved workspace data.

## Local development

Use Node.js 24 and npm 11. The workspace uses Next.js 16.5.1, React 19.3.1, TypeScript in strict mode and Tailwind CSS 4.3.3 through Turbopack.

From the repository root, run `npm ci` on a fresh checkout. Copy [`.env.example`](.env.example) to `.env.local` if needed.

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project origin, for example `https://<project-ref>.supabase.co`. Omit endpoint paths such as `/rest/v1/`. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key from **Project Settings → API Keys** or the **Connect** dialog |
| `OPENAI_API_KEY` | Leave empty for this phase |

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

If you use the dashboard, go to **SQL Editor → New query**. For each unapplied migration below, paste its complete contents into a separate query, wrap it in `begin;` and `commit;`, and click **Run**. Apply them in order. If the first two are already applied, run only the task description migration.

1. [`20261213000100_workspace.sql`](supabase/migrations/20261213000100_workspace.sql) creates tables, indexes, triggers and data policies.
2. [`20261213000200_voice_storage.sql`](supabase/migrations/20261213000200_voice_storage.sql) creates the private bucket and Storage policies.
3. [`20261213000300_task_description.sql`](supabase/migrations/20261213000300_task_description.sql) adds searchable descriptions to tasks and gives existing tasks an empty description.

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
npm run build
npm start
```

Use a disposable local Supabase stack for the rollback-only [SQL security checks](supabase/tests/workspace_security.sql). From an initialized checkout, run the commands below and replace `LOCAL_DATABASE_URL` with the local database URL from `supabase status`.

```sh
supabase start
supabase db push --local
supabase status
psql LOCAL_DATABASE_URL -v ON_ERROR_STOP=1 -f supabase/tests/workspace_security.sql
```

The fixture checks two separately scoped owner identities, an unprovisioned authenticated identity, and the anonymous role.

With a provisioned owner, verify sign-in, reload and sign-out. Create a project, link a note and task, and verify the dashboard after reload. Toggle a checklist item and confirm the note reports **Saved** and reopens with the item checked. Edit the same note in two tabs to verify the stale write is reported. Record, play, download and delete a short audio clip. Save a manual transcript and find it in global search. Check the layouts at narrow and wide widths and switch between both themes. Block a write in browser developer tools to test retry without discarding the edit. Use a disposable test project to verify the live Auth and Storage HTTP APIs across separate accounts.

The hosted migration application, owner provisioning, email delivery and signed-in end-to-end checks require access to the Supabase project.

## Project documentation

- [Product specification](docs/PRODUCT_SPECIFICATION.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Design system](docs/DESIGN_SYSTEM.md)
- [Implementation plan](docs/IMPLEMENTATION_PLAN.md)
