# System architecture

## Proposed modular monolith

Next.js renders protected routes with a request-scoped Supabase session. Modules own queries, mutation validation and rules. PostgreSQL owns integrity, transaction boundaries and RLS. Keep the approved UI primitives and Tiptap. Reuse React context for shell state, capture and preferences. Keep records in domain-specific route data with bounded list queries. Introduce only the shared code a second real module needs.

| Boundary | Responsibility |
| --- | --- |
| Protected layout and Proxy | Verify live owner at the layout and claims at navigation. Route guards, server actions and handlers independently verify owner. |
| Projects and shared tasks | Canonical project IDs, milestones, task workflow, resources and status. Personal planner and freelance consume the same task IDs. |
| Knowledge and capture | Canonical notes, recordings and transcripts. Inbox links to typed sources/destinations. OCR processing stays in the browser. |
| People and skills | Clients belong to freelance. Career profile and skills provide curated reusable data. Academic records and employment are separate entry types. |
| Documents and finance | Issue immutable billing snapshots and export scoped records. Store currencies explicitly. Reconcile payments using transactions. |
| Integrations | Groq remains server-only and explicit. Manual repository metadata requires no GitHub credentials. Later scheduled delivery and GitHub sync remain optional. |

## Data flow

Read small summaries through the authenticated server. Fetch cursor-paginated lists keyed by stable timestamps plus ID. Load rich editor bodies only when opened. Mutations validate fields and rely on RLS plus owner-scoped FKs. Use bounded security-invoker database functions for atomic operations such as inbox processing or invoice issuance. Return typed safe errors. Invalidate affected route or summary after success and preserve failed drafts. Keep v1 browser CRUD during compatible transitions and limit serverless payloads by continuing direct authenticated upload to private Storage.

Search uses owner-authorized indexed queries and server-sized results. Use weighted per-source vectors with an RLS-invoker union/RPC and a whitelist of result types. Avoid copying private records into a shared external index. Avoid caching owner responses across users or sessions. Only public assets and application shell fragments can use shared caches safely.

## Cross-module release dependencies

Projects and task compatibility precede planner, client engagements, portfolio and project-related exports. Skills precede CV selection. Financial money rules precede invoice issuance. In-app reminders precede optional push. The Knowledge Base and typed associations tie these together without needing a universal records table.

Defer heavy scanner workers, PDF generation and editor chunks until their features are used. Benchmark the shell and server requests with synthetic growth data. Measure payload, query count, index usage and mobile memory. Keep local OCR cancellation and lazy loading.
