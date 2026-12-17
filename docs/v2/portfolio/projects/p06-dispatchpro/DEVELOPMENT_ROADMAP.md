# DispatchPro · Development roadmap

**Development status** · Reported completed · owner-reported

## Proposed delivery sequence

1. Correlate verified revisions.
2. Exercise tenant and job workflow using synthetic addresses.
3. Prove event ordering and failed-delivery handling.
4. Review deployment health and privacy.
5. Publish a runbook for support.

## Verification gate

Acceptance uses a synthetic order from create to assigned, delivered or failed, with correct timestamped events. Test role permissions, company isolation and retry when an update races. Defer third-party maps and live tracking until scope is confirmed.

[Project brief](PROJECT_BRIEF.md) · [Product requirements](PRODUCT_REQUIREMENTS.md) · [System architecture](SYSTEM_ARCHITECTURE.md) · [Commercial plan](COMMERCIAL_PLAN.md) · [Evidence and resources](EVIDENCE_AND_RESOURCES.md)
