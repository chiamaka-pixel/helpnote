# PayFlow · Product requirements

The requirements below describe the intended product. The [evidence register](EVIDENCE_AND_RESOURCES.md) records what was observed.

## Roles and user story

Operator and independent reviewer.

An operator can reconcile a sandbox payment reference once and a reviewer can trace a reversal.

## Intended workflow

Proposed user drafts a synthetic payment instruction, reviewer approves it and records a fixture provider event against a stable external reference.

## First release and acceptance criteria

MVP is a simulation with auditable transitions, amount/currency checks and retry safety. Test duplicate external events and decimal rounding. Exclude custody, actual transfers, lending and banking integrations until separately approved.

## Constraints

Defer live funds movement, third-party routing and payouts pending review and separate authorization.

Monetary loss, unauthorized approvals, duplication, reconciliation drift and regulatory exposure. Keep simulated records clearly labelled and seek professional review before live use.

[Project brief](PROJECT_BRIEF.md) · [System architecture](SYSTEM_ARCHITECTURE.md) · [Development roadmap](DEVELOPMENT_ROADMAP.md) · [Commercial plan](COMMERCIAL_PLAN.md) · [Evidence and resources](EVIDENCE_AND_RESOURCES.md)
