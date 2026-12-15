# SchoolHub · System architecture

## Technical evidence and direction

Verified Django/DRF backend and React/Vite/TypeScript frontend with separate Git roots. Models include schools, users, sessions, terms, enrolments, students, results, timetables, invoices and payments. PostgreSQL driver, Django Axes and password-reset dependencies are declared. Review tenant filters and synthetic fee tests before deployment.

## Design risks and constraints

Student/minor privacy, cross-school access, result integrity and incorrect fee balances. Require role and retention review with synthetic student data.

## Scope basis

School admin configures session, classes and subjects. Teacher records attendance/results within a class. Authorized staff review or record fees. A user from another school must not see or mutate the records.

[Project brief](PROJECT_BRIEF.md) · [Product requirements](PRODUCT_REQUIREMENTS.md) · [Development roadmap](DEVELOPMENT_ROADMAP.md) · [Commercial plan](COMMERCIAL_PLAN.md) · [Evidence and resources](EVIDENCE_AND_RESOURCES.md)
