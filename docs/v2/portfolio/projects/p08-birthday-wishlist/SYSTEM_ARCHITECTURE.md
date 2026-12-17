# Birthday Wishlist · System architecture

## Technical evidence and direction

Confirmed primary Next.js/React/TypeScript + Supabase client, payment initialization/verify endpoints, callback page and analytics login/export. Separate `goodysleek-birthday-wishlist` has different admin endpoints. No remote DB policy inspection. Use fixture transactions, protected organizer routes and explicit environment separation.

## Design risks and constraints

Payment verification, personal contributor data, public analytics and late contributions after event closure. Confirm visibility and retention with owner.

## Scope basis

Guest opens a share link, selects a wish and optionally initiates a contribution. Backend verifies the result before counting it. Organizer checks private analytics; no guest lists are made public by default.

[Project brief](PROJECT_BRIEF.md) · [Product requirements](PRODUCT_REQUIREMENTS.md) · [Development roadmap](DEVELOPMENT_ROADMAP.md) · [Commercial plan](COMMERCIAL_PLAN.md) · [Evidence and resources](EVIDENCE_AND_RESOURCES.md)
