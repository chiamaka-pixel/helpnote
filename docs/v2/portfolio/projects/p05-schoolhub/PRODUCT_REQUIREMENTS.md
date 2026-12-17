# SchoolHub · Product requirements

The requirements below describe the intended product. The [evidence register](EVIDENCE_AND_RESOURCES.md) records what was observed.

## Roles and user story

School administrator, teacher and finance operator.

A school administrator can reconcile a fee payment within one school without exposing another school’s student data.

## Intended workflow

School admin configures session, classes and subjects. Teacher records attendance/results within a class. Authorized staff review or record fees. A user from another school must not see or mutate the records.

## First release and acceptance criteria

Verify the implemented attendance, timetable and invoice interfaces across roles. Acceptance includes duplicate enrolment rejection, one attendance record per approved slot, invoice reconciliation and readable permission failures. Defer district-scale reporting and live payment until authorized.

## Constraints

Defer additional parent and payment integrations until tenant and provider permissions are established.

Student/minor privacy, cross-school access, result integrity and incorrect fee balances. Require role and retention review with synthetic student data.

[Project brief](PROJECT_BRIEF.md) · [System architecture](SYSTEM_ARCHITECTURE.md) · [Development roadmap](DEVELOPMENT_ROADMAP.md) · [Commercial plan](COMMERCIAL_PLAN.md) · [Evidence and resources](EVIDENCE_AND_RESOURCES.md)
