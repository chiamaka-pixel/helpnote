# Kora & Thread · Development roadmap

**Development status** · Paused · owner-confirmed in 2.0D.2

## Confirmed source at the pause

The confirmed repository contains catalogue, product variants, cart, wishlist, reviews and order management. These observations describe source code at the audited revision.

## Remaining work if development resumes

1. Map variant, price and order transitions. Verify stock reservation and concurrent checkout in the payment sandbox.
2. Verify checkout callbacks, repeated provider notifications, refund behavior and payment reconciliation.
3. Verify fulfillment transitions, order-access boundaries and failure handling.
4. Run end-to-end desktop and mobile testing from product selection through order completion and refund.
5. Verify which revision is deployed, review deployment configuration and smoke-test the hosted workflow with owner-approved access. Record release and rollback evidence.

## Verification gate

Verify variant availability, no oversell during concurrent checkouts, unauthorized order access denial and duplicate payment-notification protection. Determine which Paystack integration is live or sandboxed before claiming checkout readiness.

[Project brief](PROJECT_BRIEF.md) · [Product requirements](PRODUCT_REQUIREMENTS.md) · [System architecture](SYSTEM_ARCHITECTURE.md) · [Commercial plan](COMMERCIAL_PLAN.md) · [Evidence and resources](EVIDENCE_AND_RESOURCES.md)
