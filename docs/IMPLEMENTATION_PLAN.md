# HelpNote implementation plan

Phases 1-3 established the foundation, design system and workspace interfaces. Phase 4 connects that workspace to Supabase. See the [setup and verification instructions](../README.md) for hosted configuration.

| Phase | Scope | Exit criteria |
| --- | --- | --- |
| 1. Foundation | Audit the existing scaffold and dependency tree. Document product, architecture and visual direction. Establish structure and local checks. | Root, lockfile, strict mode, Tailwind and Git ignores verified. TypeScript, ESLint and the production build pass. |
| 2. Design system | Establish the identity, semantic tokens, appearance preferences and reusable primitives. Provide a development preview. | Both themes, keyboard interactions and responsive layouts pass verification. The preview is inaccessible in production. |
| 3. Workspace interfaces | Build the dashboard, notes and checklists, tasks, projects, voice capture, search and settings. | The existing workspace is usable on desktop and mobile. |
| 4. Private access and persistence | Add Supabase SSR authentication, owner-scoped SQL and Storage policies, saved workspace data, private recording storage and editable transcripts. | The owner can manage saved records, recover from failed writes and retrieve audio privately. |
| 5. Automatic transcription | Add owner-initiated transcription and retries for saved recordings. | Transcription requests use authorized audio and persist status and results. |
| 6. Release | Validate keyboard and mobile workflows, authenticate and test production-like environments, deploy to Vercel and Supabase, and verify backup and recovery. | Deployment smoke checks pass, RLS and Storage access are verified, and rollback and recovery steps are documented. |

## Foundation follow-up

The Next.js ESLint preset currently resolves plugins whose declared peers stop at ESLint 9. The lockfile uses ESLint 9.39.5 to keep those peers satisfied. ESLint 9 is end of life. Recheck the preset and its plugin ranges for a supported ESLint release before production. [ESLint version support](https://eslint.org/version-support/)

Add integration packages only when their first use is implemented. Review the relevant guides bundled with the installed Next.js version and run typecheck, lint and build at each phase boundary. Include authenticated and denied-access cases in verification for any phase that adds persistence.
