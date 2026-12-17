# Security and privacy

Preserve single-owner sessions and closed registration. Every feature verifies owner claims and session at its entry point, scope by auth UID, and RLS on all underlying sources. Use both `USING` and `WITH CHECK` where relevant, and test anonymous, unprovisioned, first owner and second fixture owner access. Profiles cannot grant the authorization claim. Scope intercepting Proxy, protected leaves, actions, handlers, RPCs, search and exports independently. Use security-invoker SQL by default, restrict EXECUTE, and audit any exception for a fixed search path and explicit ownership.

| Area | Sensitive surface and safeguard |
| --- | --- |
| Projects and developer | Proprietary research, GitHub credentials and snippets. Escape rendered content, validate link schemes/hosts, avoid token storage, scope repository sync and redact failure logs. |
| Knowledge and capture | Voice, OCR, links and drafts. Explicit Groq transfer, no transcript/audio logs, private object authorization and short signed downloads. Safe MIME, bounds and worker limits. Avoid saving persisted drafts to shared devices by default. |
| Personal and education | Journal, schedule, grades, roles and contacts. No sensitive push excerpts, opt-in search scope, export limited to selected records. |
| Career | Contact and meeting notes, applications, CVs, salaries, references and certificates. Scope search and exports. Authorize downloads independently and validate each typed link. |
| Freelance and finance | Client identity, invoices, financial records. No bank credentials, payer card data or passwords. Immutable issued records, approval for irreversible changes, separate logs from report data. |
| Settings and exports | Keep exports owner-only with private/no-store responses, appropriate download headers and expiry for temporary objects. Verifiable backup and deletion policies. |

Validate input sizes and types server-side, constrain rich-text nodes and links, and keep strings inert. Never log private content, account identifiers unnecessarily, tokens, signed URLs or raw provider errors. Keep service role and Groq credentials server-only and never use service role as an authentication shortcut. Validate origin on state-changing routes, limit report/query budgets and retain existing CSP and disabled framing. Owner credentials must be used only for authorized production smoke tests. Keep backups encrypted outside Git and keep preview fixtures isolated from real workspace data. Document owner recovery and rotation; test recovery email separately from code exchange.

For Career files, use owner-qualified metadata and versions, explicit upload state, content verification, bounded parser work, private object keys and short-lived signed access. Validate bytes, supported types and expansion bounds. Preserve immutable submissions and review purge and retention rules. Log safe operation IDs and error categories without CV or message text, personal details or file bytes. Check exports for formula injection and linked-record leakage.

Before each phase, review new data boundaries and dependencies. Run RLS/path tests even if the UI hides the action. Preserve v1’s authorization and Storage regression tests.
