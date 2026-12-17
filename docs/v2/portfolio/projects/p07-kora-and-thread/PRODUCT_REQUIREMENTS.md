# Kora & Thread · Product requirements

The requirements below describe the intended product. The [evidence register](EVIDENCE_AND_RESOURCES.md) records what was observed.

## Roles and user story

Shopper, fulfillment operator and store administrator.

A shopper can order the selected size and color without selling the last unit twice.

## Intended workflow

Shopper chooses a variant, updates a cart, checks out and receives an order reference. Staff handle fulfilment and changes. Customer sees only their own orders.

## First release and acceptance criteria

Verify variant availability, no oversell during concurrent checkouts, unauthorized order access denial and duplicate payment-notification protection. Determine which Paystack integration is live or sandboxed before claiming checkout readiness.

## Constraints

Defer international logistics and follow-up marketing until stock and refunds reconcile in sandbox.

Oversell and duplicate payments, lost size selections, consent for reviews/subscriber lists and unsupported refund policy. Obtain business/legal review of customer terms.

[Project brief](PROJECT_BRIEF.md) · [System architecture](SYSTEM_ARCHITECTURE.md) · [Development roadmap](DEVELOPMENT_ROADMAP.md) · [Commercial plan](COMMERCIAL_PLAN.md) · [Evidence and resources](EVIDENCE_AND_RESOURCES.md)
