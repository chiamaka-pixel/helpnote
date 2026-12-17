# Financial management

Career and Events can store estimated ticket, registration, transport, accommodation, data, training, certification, print/CV, interview, placement and membership expenses. Estimates record category, amount, currency and context without posting a transaction. When Finance ships, record actual expense, payment date and document once in the chosen ledger and link it to the event, application or programme. Use NGN as editable default and exact per-currency totals. A record with multiple context links counts once in consolidated totals. Permit actual expenses without a prior estimate and preserve owner-approved corrections. No payment processing is part of the Career amendment. [Events specification](TECH_EVENTS_AND_OPPORTUNITIES_SPECIFICATION.md)

Financial records belong to Personal, Freelance or Software Product scope. Keep accounts and categories scoped, support imports only after source/deduplication review, and distinguish forecast obligations from posted transactions. The initial design is record management for one owner.

| Scope | Records and reports |
| --- | --- |
| Personal | Income, expenses, bills, savings goals, categories, payment dates, upcoming recurring obligations and monthly actuals. |
| Freelance | Invoices, payments, outstanding balance, billable hours and expenses. Show billed revenue and received cash as distinct figures. |
| Product | Development, hosting, domains, subscriptions, licensing/maintenance receipts and operating costs linked to existing projects where relevant. |

Store signed or direction-typed minor units with ISO currency codes and date-only posting dates. Document immutable/reversal behavior for posted linked entries. An invoice payment references one source event with a unique idempotency key so the dashboard cannot count both the invoice and payment as cash. Transfers need paired records or are deferred; do not count transfers toward income/expense. NGN defaults to kobo. Keep separate currency totals unless a future approved FX method records rate/source/date. Never split one untyped aggregate across currencies.

Report actual income/expense, outstanding invoices, project costs and monthly/category breakdowns from canonical records. Export CSV/JSON with period, scope, currency and posting definition. Guard formulas in CSV, require explicit filters for sensitive exports and display scope before confirming. No credentials, bank/card details, gateway, bank syncing or financial advice. Statutory taxes and compliance review are owner decisions. Test allocation/void and rounding in [billing](FREELANCE_AND_BILLING_SPECIFICATION.md).
