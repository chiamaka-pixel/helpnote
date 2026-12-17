# Front Desk Manager · System architecture

## Technical evidence and direction

Proposed Laravel or Django-style server-rendered dashboard with branch-scoped staff access, Visit, DeskTask and Handoff entities. Prefer transactional updates and a simple local/online fallback plan. Candidate stack remains unsettled.

## Design risks and constraints

Visitor privacy, shoulder-surfing and unaudited handoffs. Minimize personal records and restrict supervisor views.

## Scope basis

Operator registers a visit or desk task, records arrival/handoff and closes or transfers ownership. Supervisor sees open tasks without unnecessary visitor details.

[Project brief](PROJECT_BRIEF.md) · [Product requirements](PRODUCT_REQUIREMENTS.md) · [Development roadmap](DEVELOPMENT_ROADMAP.md) · [Commercial plan](COMMERCIAL_PLAN.md) · [Evidence and resources](EVIDENCE_AND_RESOURCES.md)
