# DispatchPro · System architecture

## Technical evidence and direction

Verified Next.js/React + Django REST split, PostgreSQL driver, SimpleJWT, and frontend server session/backend adapters. Accounts include invitations. Jobs and fleet apps hold assignment and event data. Backend test dependencies are declared. Check tenant-scoped permissions and callback/session behavior on the deployment baseline.

## Design risks and constraints

Driver/contact location confidentiality, dispatch auditability, wrong-company access and duplicate job events. Use least privilege and clear error recovery.

## Scope basis

Dispatcher creates a job and assigns a driver in the correct company. Driver records progress or failure. Dispatcher reviews history and reassigns only where policy allows.

[Project brief](PROJECT_BRIEF.md) · [Product requirements](PRODUCT_REQUIREMENTS.md) · [Development roadmap](DEVELOPMENT_ROADMAP.md) · [Commercial plan](COMMERCIAL_PLAN.md) · [Evidence and resources](EVIDENCE_AND_RESOURCES.md)
