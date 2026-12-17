# StockSure · System architecture

## Technical evidence and direction

Proposed PostgreSQL stock movement ledger and Django admin/REST boundary. Separate product, batch, location, receipt and signed movement; derive balance with transactional stock changes and enforce outlet roles. Real patient identifiers are unnecessary for inventory-only scope.

## Design risks and constraints

Stock and expiry misrepresentation, unauthorized adjustments, traceability and local pharmacy rules. Obtain regulatory and professional review before live use.

## Scope basis

Staff receives a batch, records a controlled issue or adjustment, identifies expiring stock and reconciles quantities against a count. Managers review the audit trail.

[Project brief](PROJECT_BRIEF.md) · [Product requirements](PRODUCT_REQUIREMENTS.md) · [Development roadmap](DEVELOPMENT_ROADMAP.md) · [Commercial plan](COMMERCIAL_PLAN.md) · [Evidence and resources](EVIDENCE_AND_RESOURCES.md)
