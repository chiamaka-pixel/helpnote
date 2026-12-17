# HelpNote · System architecture

## Technical evidence and direction

Source-code verified Next.js App Router, React, TypeScript, Supabase Auth/PostgreSQL/private Storage and RLS. Browser MediaRecorder, Tesseract.js and PDF.js. Server calls Groq for opted-in audio. V2 migrations preserve legacy task state and use owner-scoped FKs. Use local PostgreSQL/Node/Edge tests and isolated Preview when authorized.

## Design risks and constraints

Workspace privacy, risky data migrations and accidental production provider calls during tests. Continue RLS checks, backup rehearsal and loopback fixture separation.

## Scope basis

Owner signs in, captures a note, voice clip or scanned text, links tasks to a project, tracks milestones and exports selected sections. v1 validates the private workspace; the detailed project workspace and exports are local v2 capabilities.

[Project brief](PROJECT_BRIEF.md) · [Product requirements](PRODUCT_REQUIREMENTS.md) · [Development roadmap](DEVELOPMENT_ROADMAP.md) · [Commercial plan](COMMERCIAL_PLAN.md) · [Evidence and resources](EVIDENCE_AND_RESOURCES.md)
