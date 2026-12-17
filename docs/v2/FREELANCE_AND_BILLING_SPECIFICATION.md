# Freelance and billing

Use shared professional organizations and contacts for prospects and clients. An owner can link a Career freelance opportunity or outreach to an existing engagement or create an engagement explicitly from the shared record. Keep billing-specific roles, agreements and money fields within Freelance, with typed references back to identity and Projects. Link selected, shareable freelance experience to professional documents by owner action. Preserve prospect conversations and follow-up Tasks by ID. [Professional networking](PROFESSIONAL_NETWORKING_SPECIFICATION.md)

Clients hold person/company, contact, status, communication notes and engagements. An engagement references an existing project, with brief, scope, requirements, deliverables, dates, change requests, feedback, maintenance, value, deposit and payment terms. Track deliverables with existing tasks and project milestones when suitable. Maintain private agreement references and optional future private files. Treat drafted terms as owner material requiring appropriate legal review.

Time tracking supports manual entries and start/stop with persisted UTC timestamps, optional task, billable flag and rate effective for that entry. Derive elapsed time from timestamps, handle pause/close explicitly, prevent duplicate running timers and lock billed intervals against silent edits.

## Documents

| Type | Contents and lifecycle |
| --- | --- |
| Proposal | Editable template with scope, exclusions, deliverables, solution, estimated cost, schedule, payment terms and validity. Snapshot upon finalization. |
| Quotation | Line descriptions, decimal quantities, unit prices, discounts, applicable taxes, validity and explicit draft/issued/accepted/expired states. Acceptance is owner-recorded. |
| Invoice | Owner-authorized issued number, client and payment instructions snapshot, project, issue/due dates, item rows, subtotal, discounts/tax, totals, notes and currency. Drafts are editable. Issued details stay immutable. Track payments, due date and void separately. |

Use a transaction to assign the next unique number per approved series and freeze terms and totals. Avoid requiring gap-free tax numbering until verified. Represent amounts as integer minor units using PostgreSQL bigint and quantity/rates as bounded numeric. Use numeric/BigInt or decimal strings through application boundaries. Proposal is line-level rounding with a documented tie rule and nonnegative result. Approve discount/tax order and statutory rules before issuance. Rounding occurs in one shared implementation and is validated server-side.

Record manual payments and apply them to invoices transactionally. Currency must agree. Reject over-allocation pending credit/refund policy. Derive outstanding and partial/paid states from confirmed, non-reversed allocations. Overdue is a computed flag on issued, unpaid invoices past the owner-local due date. Voiding paid documents or revising issued balances requires a defined reversal flow. Generate scoped printable PDFs using shared document conventions. Payment gateways and external mailing are deferred. Test concurrent issuance, boundary rounding, partial payments and scoped print output.
