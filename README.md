# HelpNote

HelpNote is a private, single-user productivity workspace for rich-text notes, checklists, tasks, projects, voice recordings and transcripts. Global search and account settings bring that work together.

The app opens to the HelpNote dashboard and includes notes, tasks, projects, browser audio recording, session search, and appearance settings. Workspace content lives in the current tab until you reload or close it. Download recordings to keep the audio. Authentication, durable storage, and automatic transcription require the planned Supabase and OpenAI integrations.

## Local development

The foundation was verified on Windows with Node.js 24.16.0 and npm 11.13.0. The app uses Next.js 16.5.1, React 19.3.1, TypeScript in strict mode and Tailwind CSS 4.3.3 through Turbopack.

From the repository root, use `npm ci` on a fresh checkout to install the locked dependencies. Use the existing installation when dependencies are already in place.

```sh
npm run dev
```

Open [localhost:3000](http://localhost:3000) for the workspace. Browser audio recording requires microphone permission and a secure context such as localhost or HTTPS. The design system remains an internal development route at `/design-system`. In Windows PowerShell, use `npm.cmd` in place of `npm` if the execution policy blocks `npm.ps1`.

Before submitting a change, run these commands in sequence so that Next.js route type generation and the production build write their outputs separately.

```sh
npm run typecheck
npm run lint
npm run build
```

Use `npm start` to serve the production build locally.

## Environment variables

The current app runs with no credentials. When integrations are configured, copy [`.env.example`](.env.example) to `.env.local` and fill in the three values.

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Public Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Browser-safe Supabase publishable key used with Auth and RLS |
| `OPENAI_API_KEY` | Server-only credential for transcription |

Git ignores local environment files. Set deployment values in Vercel for the relevant environment. Only the documented public Supabase values use the `NEXT_PUBLIC_` prefix.

## Project documentation

- [Product specification](docs/PRODUCT_SPECIFICATION.md)
- [Architecture and folder boundaries](docs/ARCHITECTURE.md)
- [Design system](docs/DESIGN_SYSTEM.md)
- [Implementation plan](docs/IMPLEMENTATION_PLAN.md)

Read [AGENTS.md](AGENTS.md) and the relevant guides bundled with the installed Next.js version before changing framework code. Vercel is the planned application host and Supabase is the planned data and authentication provider.
