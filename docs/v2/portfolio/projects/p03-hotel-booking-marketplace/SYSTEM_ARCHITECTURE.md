# Hotel Booking Marketplace · System architecture

## Technical evidence and direction

Candidate checkout implements React admin UI, Next.js guest UI and Express/Mongoose API with auth, room, booking and reviews routes. Adoption is undecided. A marketplace design needs property/room-type/inventory/booking relations, a server transaction or hold, authorization by operator and consistent date-zone rules. Review license and test fixture coverage before reuse.

## Design risks and constraints

Overbooking, misleading prices, guest privacy, third-party source licensing and settlement disputes. Require owner confirmation and professional review of booking/payment terms before commerce.

## Scope basis

Guest searches by stay and location, inspects occupancy and cancellation terms and requests a valid booking. Operator maintains property inventory. A simultaneous final-unit request must resolve predictably without overbooking.

[Project brief](PROJECT_BRIEF.md) · [Product requirements](PRODUCT_REQUIREMENTS.md) · [Development roadmap](DEVELOPMENT_ROADMAP.md) · [Commercial plan](COMMERCIAL_PLAN.md) · [Evidence and resources](EVIDENCE_AND_RESOURCES.md)
