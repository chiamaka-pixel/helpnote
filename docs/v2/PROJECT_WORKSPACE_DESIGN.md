# Project workspace design

## Everyday workflow

List with type/status/category filters and search. Create and edit arbitrary projects. Duplicate only approved scopes (initially metadata and selected editable templates). Exclude historical activity, invoices and original records from duplication. Archive and restore without changing project ID or linked notes/tasks. Show dependencies and explicit next actions. Reserve permanent deletion for later policy review.

Overview holds original title, optional working brand, description, type, industry, priority, dates, objectives, problem/solution, audience, development status, commercial stage, measured progress, current milestone and next action. Start with an owner-entered brief, then populate sections with evidence.

| Section | Content and workflow |
| --- | --- |
| Research | Record questions, competitor/market findings, feasibility, customer interview evidence, source/date and brand checks. Label hypothesis, owner report, or verified observation. |
| Requirements | Vision, roles, stories, functional and nonfunctional requirements, measurable acceptance, MVP, future scope, dependencies and exclusions. |
| Engineering | Stack, architecture, entities, API, roles, security, design references, testing/deployment, decisions and debt. Reuse notes and link sources. |
| Roadmap | Phases, milestones, task/subtask, priorities, dates, dependencies, blockers, Kanban and timeline. A milestone dependency must stay within the owner/project and avoid cycles. |
| Journal and issues | Timestamped updates, lessons, decisions, bug reproduction, expected/actual, severity, priority, resolution and release/task links. |
| Commercial | Target market, positioning, business/pricing/licensing models, costs/revenue where available, validation, branding/trademark evidence, launch, sales, support and maintenance. No implied readiness from shipping. |
| Resources | Repositories and deployments, references, notes, tasks, recordings/transcripts and scanner-derived notes. Export only selected sections and records. |

## Proposed lifecycle

Development vocabulary includes idea, research, planning, design, in development, testing, paused, completed, deployed and maintenance. Archive is independent of lifecycle. Commercial vocabulary covers not intended for sale, concept, validation, planning, preparing, ready, launched, active customers and discontinued. Keep unknown when evidence is missing. Maintain the legacy label during compatibility and surface disagreements for owner review.

Use completion of explicitly included milestones over the number of included milestones. Give each equal weight initially, include active incomplete milestones, exclude canceled milestones and display numerator/denominator. Show unmeasured when none qualify. Milestone completion is an explicit action with a visible outstanding-task warning. Report task progress separately. Creation and archival should work regardless of the seed inventory.

## Individual documentation method

1. Resolve exact name and repository using [inventory and source review](PROJECT_INVENTORY.md). Save source type, URL/path, ref, inspected date and evidence summary.
2. Compare README claims with workflows, source, tests, deployment and tagged release metadata. Mark “code present”, “tested”, “owner-reported”, “unverified” or “hypothesis” against the relevant field.
3. Draft the smallest project-specific brief and milestones from observed capability gaps and explicit owner objectives. Park questions on missing stakeholders, identity, competitors or brand rights. Avoid copying generic milestones into every workspace.
4. Review with owner before ingesting verified facts and proposed milestones. A completed or deployed project may still carry an unassessed commercial status.
