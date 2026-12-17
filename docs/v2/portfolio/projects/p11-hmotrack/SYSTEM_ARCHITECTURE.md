# HMOTrack · System architecture

## Technical evidence and direction

Proposed web app backed by normalized PostgreSQL case/status-event records and organization-scoped identities. Add provider-specific connectors only after supported contracts and audit APIs are confirmed. Test retries and strict authorization on case searches/exports.

## Design risks and constraints

Coverage and health claims can be sensitive and high-stakes. Restrict data, preserve decision provenance and require legal/clinical process review before operational decisions.

## Scope basis

Operator logs a reference with minimal case data, routed reviewer records decision or missing information, and authorized participants see the result.

[Project brief](PROJECT_BRIEF.md) · [Product requirements](PRODUCT_REQUIREMENTS.md) · [Development roadmap](DEVELOPMENT_ROADMAP.md) · [Commercial plan](COMMERCIAL_PLAN.md) · [Evidence and resources](EVIDENCE_AND_RESOURCES.md)
