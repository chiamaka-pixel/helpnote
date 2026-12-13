# HelpNote implementation plan

Phase 1 established the repository and engineering foundation. Phase 2 establishes the design system. Phase 3 starts after approval.

| Phase | Scope | Exit criteria |
| --- | --- | --- |
| 1. Foundation | Audit the existing scaffold and dependency tree. Document product, architecture and visual direction. Establish structure and local checks. | Root, lockfile, strict mode, Tailwind and Git ignores verified. TypeScript, ESLint and the production build pass. |
| 2. Design system | Establish the identity, semantic tokens, appearance preferences and reusable primitives. Provide a development preview. | Both themes, keyboard interactions and responsive layouts pass verification. The preview is inaccessible in production. |
| 3. Private access | Add Supabase SSR auth, owner provisioning, protected workspace routes, and initial local migrations and policy tests. | Owner sign-in and sign-out work. Anonymous and unrelated authenticated requests cannot access workspace routes or data. |
| 4. Core workspace | Build projects, notes and checklists, tasks and a dashboard driven by saved data. Bring in Tiptap and Zod where used. | The owner can manage real records, see accurate dashboard data and recover from validation and save failures. |
| 5. Capture and retrieval | Add MediaRecorder audio capture, private storage, OpenAI transcription, global search and settings. | Recording and retry work on supported browsers. Search, preferences and deletion preserve owner boundaries. |
| 6. Release | Validate keyboard and mobile workflows, authenticate and test production-like environments, deploy to Vercel and Supabase, and verify backup and recovery. | Deployment smoke checks pass, RLS and Storage access are verified, and rollback and recovery steps are documented. |

## Foundation follow-up

The Next.js ESLint preset currently resolves plugins whose declared peers stop at ESLint 9. The lockfile uses ESLint 9.39.5 to keep those peers satisfied. ESLint 9 is end of life. Recheck the preset and its plugin ranges for a supported ESLint release before production. [ESLint version support](https://eslint.org/version-support/)

Add integration packages only when their first use is implemented. Review the relevant guides bundled with the installed Next.js version and run typecheck, lint and build at each phase boundary. Include authenticated and denied-access cases in verification for any phase that adds persistence.
