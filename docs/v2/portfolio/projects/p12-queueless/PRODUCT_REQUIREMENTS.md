# QueueLess · Product requirements

The requirements below describe the intended product. The [evidence register](EVIDENCE_AND_RESOURCES.md) records what was observed.

## Roles and user story

Visitor, service operator and venue supervisor.

A visitor receives a usable queue token and can tell when to approach without public disclosure of identity.

## Intended workflow

Visitor takes a ticket, operator calls or transfers it, and public display shows only anonymous tokens. Operator can mark an absent visitor and use an approved override.

## First release and acceptance criteria

MVP at one site supports issue/call/skip/close and anonymous display. Simultaneous operators must not call the same ticket. Use actual queue state with clear stale/offline messaging. Defer universal scheduling and ETA forecasts.

## Constraints

Defer reservations and predictive estimates until the walk-in experience is validated under weak connectivity.

Privacy on displays, biased or arbitrary prioritization, unreliable ETAs and connection loss. Keep clear fallback processes and test accessibility.

[Project brief](PROJECT_BRIEF.md) · [System architecture](SYSTEM_ARCHITECTURE.md) · [Development roadmap](DEVELOPMENT_ROADMAP.md) · [Commercial plan](COMMERCIAL_PLAN.md) · [Evidence and resources](EVIDENCE_AND_RESOURCES.md)
