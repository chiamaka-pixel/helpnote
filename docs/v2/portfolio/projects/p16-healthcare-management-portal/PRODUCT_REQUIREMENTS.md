# Healthcare Management Portal · Product requirements

The requirements below describe the intended product. The [evidence register](EVIDENCE_AND_RESOURCES.md) records what was observed.

## Roles and user story

Facility administrator, department operator and auditor.

A facility administrator can grant a department role without exposing unrelated facilities or departments.

## Intended workflow

Proposed administrator manages staff roles and service metadata, then views operational summaries that expose only role-relevant data.

## First release and acceptance criteria

MVP models one admin workflow plus role matrix and synthetic reports. Test unauthorized exports, branch scoping and audit trace completeness. Exclude clinical charting and unrestricted record aggregation.

## Constraints

Defer clinical records and billing until the first administrative workflow and data boundaries are approved.

Sensitive data, privilege escalation, overbroad dashboards and cross-facility exports. Require legal/data governance review before deployment with real records.

[Project brief](PROJECT_BRIEF.md) · [System architecture](SYSTEM_ARCHITECTURE.md) · [Development roadmap](DEVELOPMENT_ROADMAP.md) · [Commercial plan](COMMERCIAL_PLAN.md) · [Evidence and resources](EVIDENCE_AND_RESOURCES.md)
