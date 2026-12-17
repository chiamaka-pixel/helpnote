# TradeWise · System architecture

## Technical evidence and direction

Proposed Python calculations with Decimal and a small relational journal; optional browser charts consume explicit data source metadata. Keep prices, simulated orders and calculated results separate, and test reproducibility against fixed fixtures.

## Design risks and constraints

Users may mistake simulated or stale results for live advice. Show assumptions/delays, no promised returns and obtain professional review before connecting live markets.

## Scope basis

User records a simulated trade, sees fee-adjusted outcomes and can inspect which assumptions and timestamps generated them.

[Project brief](PROJECT_BRIEF.md) · [Product requirements](PRODUCT_REQUIREMENTS.md) · [Development roadmap](DEVELOPMENT_ROADMAP.md) · [Commercial plan](COMMERCIAL_PLAN.md) · [Evidence and resources](EVIDENCE_AND_RESOURCES.md)
