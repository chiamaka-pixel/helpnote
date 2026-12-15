# Gadget E-commerce Platform · System architecture

## Technical evidence and direction

Verified Django models and migrations for products/variants, Offer/OfferEvent, Order/OrderItem, DeliveryZone, Payment/WebhookEvent. Local Next.js/React UI has product-card/explore routes. DB deployment and provider sandbox settings are unverified. Keep provider events idempotent and stock changes transactional.

## Design risks and constraints

Webhook replay and out-of-order updates, price/stock mismatch, buyer data and warranty representation. Review payment and consumer-facing terms before a launch.

## Scope basis

Shopper chooses product variant and delivery area, receives deterministic totals, and follows checkout. Operator reconciles an order with a verified payment and inventory outcome.

[Project brief](PROJECT_BRIEF.md) · [Product requirements](PRODUCT_REQUIREMENTS.md) · [Development roadmap](DEVELOPMENT_ROADMAP.md) · [Commercial plan](COMMERCIAL_PLAN.md) · [Evidence and resources](EVIDENCE_AND_RESOURCES.md)
