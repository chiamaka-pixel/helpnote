# Hotel Booking Marketplace · Product requirements

The requirements below describe the intended product. The [evidence register](EVIDENCE_AND_RESOURCES.md) records what was observed.

## Roles and user story

Guest, property operator, marketplace support.

A guest can reserve one available room while competing requests respect the same remaining inventory.

## Intended workflow

Guest searches by stay and location, inspects occupancy and cancellation terms and requests a valid booking. Operator maintains property inventory. A simultaneous final-unit request must resolve predictably without overbooking.

## First release and acceptance criteria

Proposed MVP uses limited participating properties and a request-to-book or test-mode flow. Confirm which before building. Test check-in/check-out ranges, invalid occupancy, date boundaries, duplicate submissions and operator isolation. Defer live settlement, dynamic pricing and channel synchronization.

## Constraints

Defer live payments and supplier integration until ownership, cancellation and reservation flow are validated.

Overbooking, misleading prices, guest privacy, third-party source licensing and settlement disputes. Require owner confirmation and professional review of booking/payment terms before commerce.

[Project brief](PROJECT_BRIEF.md) · [System architecture](SYSTEM_ARCHITECTURE.md) · [Development roadmap](DEVELOPMENT_ROADMAP.md) · [Commercial plan](COMMERCIAL_PLAN.md) · [Evidence and resources](EVIDENCE_AND_RESOURCES.md)
