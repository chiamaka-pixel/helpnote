# PayFlow · System architecture

## Technical evidence and direction

Proposed TypeScript or Django service with approval workflow and transaction-safe SQL. Store exact decimals with currency, idempotency keys and immutable event references. Separate simulated and actual environments. Use signed provider verification only for a future authorized integration.

## Design risks and constraints

Monetary loss, unauthorized approvals, duplication, reconciliation drift and regulatory exposure. Keep simulated records clearly labelled and seek professional review before live use.

## Scope basis

Proposed user drafts a synthetic payment instruction, reviewer approves it and records a fixture provider event against a stable external reference.

[Project brief](PROJECT_BRIEF.md) · [Product requirements](PRODUCT_REQUIREMENTS.md) · [Development roadmap](DEVELOPMENT_ROADMAP.md) · [Commercial plan](COMMERCIAL_PLAN.md) · [Evidence and resources](EVIDENCE_AND_RESOURCES.md)
