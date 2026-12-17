# DispatchPro · Product requirements

The requirements below describe the intended product. The [evidence register](EVIDENCE_AND_RESOURCES.md) records what was observed.

## Roles and user story

Dispatcher, driver and company administrator.

A dispatcher can reassign an eligible job while the original delivery events remain attributable and ordered.

## Intended workflow

Dispatcher creates a job and assigns a driver in the correct company. Driver records progress or failure. Dispatcher reviews history and reassigns only where policy allows.

## First release and acceptance criteria

Acceptance uses a synthetic order from create to assigned, delivered or failed, with correct timestamped events. Test role permissions, company isolation and retry when an update races. Defer third-party maps and live tracking until scope is confirmed.

## Constraints

Defer route optimization and live location until data retention, consent and driver connectivity are validated.

Driver/contact location confidentiality, dispatch auditability, wrong-company access and duplicate job events. Use least privilege and clear error recovery.

[Project brief](PROJECT_BRIEF.md) · [System architecture](SYSTEM_ARCHITECTURE.md) · [Development roadmap](DEVELOPMENT_ROADMAP.md) · [Commercial plan](COMMERCIAL_PLAN.md) · [Evidence and resources](EVIDENCE_AND_RESOURCES.md)
