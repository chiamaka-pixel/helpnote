# Birthday Wishlist · Product requirements

The requirements below describe the intended product. The [evidence register](EVIDENCE_AND_RESOURCES.md) records what was observed.

## Roles and user story

Contributor and event organizer.

An organizer can reconcile an event contribution once even if a payment callback is delivered twice.

## Intended workflow

Guest opens a share link, selects a wish and optionally initiates a contribution. Backend verifies the result before counting it. Organizer checks private analytics; no guest lists are made public by default.

## First release and acceptance criteria

Verify test-mode callback signature/provider verification, duplicate callback handling and expired or cancelled transactions. A guest must see a coherent outcome after refreshing. Exclude live payments until recipient, environment and refund policy are confirmed.

## Constraints

Defer sharing analytics and use only authorized payment fixtures for validation.

Payment verification, personal contributor data, public analytics and late contributions after event closure. Confirm visibility and retention with owner.

[Project brief](PROJECT_BRIEF.md) · [System architecture](SYSTEM_ARCHITECTURE.md) · [Development roadmap](DEVELOPMENT_ROADMAP.md) · [Commercial plan](COMMERCIAL_PLAN.md) · [Evidence and resources](EVIDENCE_AND_RESOURCES.md)
