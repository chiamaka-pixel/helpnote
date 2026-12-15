# System architecture

## Proposed modular monolith

Next.js renders protected routes with a request-scoped Supabase session. Modules own queries, mutation validation and rules. PostgreSQL owns integrity, transaction boundaries and RLS. Keep the approved UI primitives and Tiptap. Reuse React context for shell state, capture and preferences. Keep records in domain-specific route data with bounded list queries. Introduce only the shared code a second real module needs.

| Boundary | Responsibility |
| --- | --- |
| Protected layout and Proxy | Verify live owner at the layout and claims at navigation. Route guards, server actions and handlers independently verify owner. |
| Projects and shared tasks | Canonical project IDs, milestones, task workflow, resources and status. Personal planner and freelance consume the same task IDs. |
| Knowledge and capture | Canonical notes, recordings and transcripts. Inbox links to typed sources/destinations. OCR processing stays in the browser. |
| People and skills | Career, Education, Events and Freelance reuse canonical organization and contact IDs. Client-specific settings live with the freelance relationship. The professional profile selects owner-approved skills and experience. Academic records and employment remain distinct. |
| Documents and finance | Issue immutable billing snapshots and export scoped records. Store currencies explicitly. Reconcile payments using transactions. |
| Integrations | Groq remains server-only and explicit. Manual repository metadata requires no GitHub credentials. Later scheduled delivery and GitHub sync remain optional. |

## Career domain boundaries

- Shared organizations and professional contacts serve Career, Events, Education, Projects and Freelance. Client-specific settings belong to the client role or engagement. The owner profile remains separate from the contacts directory.
- Capture stores a durable draft. An explicit retry-safe action links or promotes it into an opportunity. Jobs, events and programmes share source data and identifiers, with subtype-specific fields. Applications, outreach and participation have independent histories.
- Calendar reads dated records and zoned instants, plus manual calendar entries. Stable source slots address future reminders. Preparation and follow-up link canonical Tasks and Notes.
- Documents own editable drafts and immutable versions. A submission attaches approved revisions and file versions atomically. Upload, replacement, expiring download and retention are enforced in a private file service.
- Finance owns actual expenses linked from Career and Events. Estimates remain independent. Use bounded owner queries for search and exports. [Database design](DATABASE_DESIGN.md)

## Data flow

Read small summaries through the authenticated server. Fetch cursor-paginated lists keyed by stable timestamps plus ID. Load rich editor bodies only when opened. Mutations validate fields and rely on RLS plus owner-scoped FKs. Use bounded security-invoker database functions for atomic operations such as inbox processing or invoice issuance. Return typed safe errors. Invalidate affected route or summary after success and preserve failed drafts. Keep v1 browser CRUD during compatible transitions and limit serverless payloads by continuing direct authenticated upload to private Storage.

Search uses owner-authorized indexed queries and server-sized results. Use weighted per-source vectors with an RLS-invoker union/RPC and a whitelist of result types. Avoid copying private records into a shared external index. Avoid caching owner responses across users or sessions. Only public assets and application shell fragments can use shared caches safely.

## Cross-module release dependencies

Projects and task compatibility precede planner, engagements and project exports. Shared capture, calendar, people and reminders precede Jobs and Events. CV drafts accept explicit entries early and select shared skills when available. Financial rules precede invoice issuance. In-app reminders precede optional push.

Defer heavy scanner workers, PDF generation and editor chunks until their features are used. Benchmark the shell and server requests with synthetic growth data. Measure payload, query count, index usage and mobile memory. Keep local OCR cancellation and lazy loading.
