# CareBridge · System architecture

## Technical evidence and direction

Proposed Django REST or equivalent transactional API with PostgreSQL. Separate facility, scoped membership, referral, visibility grant and status event. Server enforces tenant-qualified relations and least privilege; use event receipts for unreliable delivery. Evaluate an optional FHIR adapter rather than assuming partners support it.

## Design risks and constraints

Patient privacy and misrouting have clinical consequences. Require participant onboarding, auditable access and local professional review before real records or live integrations.

## Scope basis

Referrer prepares a minimal referral, receiving team acknowledges or redirects it, and both facilities see the disposition. Supervisors review missed handoffs without broad patient browsing.

[Project brief](PROJECT_BRIEF.md) · [Product requirements](PRODUCT_REQUIREMENTS.md) · [Development roadmap](DEVELOPMENT_ROADMAP.md) · [Commercial plan](COMMERCIAL_PLAN.md) · [Evidence and resources](EVIDENCE_AND_RESOURCES.md)
