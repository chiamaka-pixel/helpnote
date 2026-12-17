# Tech Creator Studio · System architecture

## Technical evidence and direction

Local Django app separates `content` and `video_studio` with content categories, items, source links, performance, projects and clips. SQLite-oriented local dependencies are present. Verify deployment DB and auth configuration before hosting. Reuse Django forms/views and tests, add protected media limits and storage lifecycle if needed.

## Design risks and constraints

Copying copyrighted clips or links, ingesting unbounded media, and reporting incomparable metrics. Document source rights and file/metric definitions.

## Scope basis

Creator captures an idea with a source link, organizes draft and platform, records results manually, and groups clips in a video project.

[Project brief](PROJECT_BRIEF.md) · [Product requirements](PRODUCT_REQUIREMENTS.md) · [Development roadmap](DEVELOPMENT_ROADMAP.md) · [Commercial plan](COMMERCIAL_PLAN.md) · [Evidence and resources](EVIDENCE_AND_RESOURCES.md)
