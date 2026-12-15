# HelpNote · Product requirements

The requirements below describe the intended product. The [evidence register](EVIDENCE_AND_RESOURCES.md) records what was observed.

## Roles and user story

Authenticated HelpNote owner.

The owner can reconnect a project to its existing notes and tasks and export selected sections without changing project ownership.

## Intended workflow

Owner signs in, captures a note, voice clip or scanned text, links tasks to a project, tracks milestones and exports selected sections. v1 validates the private workspace; the detailed project workspace and exports are local v2 capabilities.

## First release and acceptance criteria

Accept against synthetic fixtures for v2. Check anonymous denial, unchanged v1 IDs, safe export, explicit transcription, archived milestones excluded from progress and repeatable inventory dry runs. Review private content and cold loads before any hosted release.

## Constraints

Defer multi-user collaboration and any production inventory load until separately approved.

Workspace privacy, risky data migrations and accidental production provider calls during tests. Continue RLS checks, backup rehearsal and loopback fixture separation.

[Project brief](PROJECT_BRIEF.md) · [System architecture](SYSTEM_ARCHITECTURE.md) · [Development roadmap](DEVELOPMENT_ROADMAP.md) · [Commercial plan](COMMERCIAL_PLAN.md) · [Evidence and resources](EVIDENCE_AND_RESOURCES.md)
