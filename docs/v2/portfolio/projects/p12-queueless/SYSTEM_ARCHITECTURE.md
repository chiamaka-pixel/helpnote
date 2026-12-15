# QueueLess · System architecture

## Technical evidence and direction

Proposed web client with server-generated opaque ticket codes, SQL queue entries and event stream. Start with polling suitable for low bandwidth; evaluate realtime only if the venue needs it. Gate operator actions behind site-scoped accounts.

## Design risks and constraints

Privacy on displays, biased or arbitrary prioritization, unreliable ETAs and connection loss. Keep clear fallback processes and test accessibility.

## Scope basis

Visitor takes a ticket, operator calls or transfers it, and public display shows only anonymous tokens. Operator can mark an absent visitor and use an approved override.

[Project brief](PROJECT_BRIEF.md) · [Product requirements](PRODUCT_REQUIREMENTS.md) · [Development roadmap](DEVELOPMENT_ROADMAP.md) · [Commercial plan](COMMERCIAL_PLAN.md) · [Evidence and resources](EVIDENCE_AND_RESOURCES.md)
