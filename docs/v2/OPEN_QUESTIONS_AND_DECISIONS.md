# Open questions and decisions

## Historical Projects planning decisions

| Decision | Proposed default | Owner input |
| --- | --- | --- |
| Phase order | Approve 2.0A, then 2.0B. Move no production data to Preview. | Approve the first slice and acceptance gates. |
| Status/progress | Preserve legacy status while adding lifecycle; archive separately; use equal included milestones and unknown when none are measured. | Confirm lifecycle names, milestones and archive rules. |
| Inventory mapping | Dry-run only. Keep original names, preserve existing rows, maintain candidate links as unverified. | Confirm canonical SchoolHub and Birthday Wishlist repos, possible Gadget/Portfolio matches and Kora & Thread status. Supply alternate repo or code sources for unmatched projects. |
| Commercial hosting | Evaluate before operational freelance or product business use. Keep current release stable while deciding. | Confirm usage and hosting eligibility; approve any cost ceiling separately. |

## Career amendment decisions

| Decision | Proposed default | Owner approval or evidence |
| --- | --- | --- |
| Sequence | Projects release review precedes 2.1A. Hosted import remains separately approved. | Approve first implementation slice and isolated verification. |
| Directory, workflow and duplicates | Minimal details, probable match review, editable labels with stable semantics and dated corrections. | Confirm merge/redirect policy, starter categories and archive visibility. |
| Calendar | Africa/Lagos default, original scheduled zone and in-app baseline. | Confirm date cutoffs, daylight saving behavior, recurrence and optional delivery needs. |
| Search and Storage | Metadata-first search, private revisioned files and scoped exports. | Approve sensitive search fields, formats/limits, signed expiry, retention and purge, and optional snapshot artifacts. |
| CV export | Printable A4 PDF first with explicit profile mapping and selected fields. | Confirm starting templates, DOCX expectations and exact retained submission artifacts. |
| Discovery and Finance | Manual sources, NGN default and per-currency totals. | Confirm discovery scope, ledger handoff and hosting eligibility before business use. |

The [portfolio owner decisions](portfolio/OWNER_DECISIONS.md) govern remaining inventory mapping and repository questions.

## Before dependent phases

- Choose whether Africa/Lagos fills only new preferences or also previously unset settings. Confirm annual/weekly planning boundaries and overnight-shift interpretation.
- Confirm permitted journal, finance and career search exposure, attachment categories, size/retention and purge rules. Confirm backup custody, review cadence and RPO/RTO after rehearsal.
- Confirm professional details, skills and document templates using owner evidence. Verify existing production recovery delivery and allowed redirect configuration separately.
- Specify invoice series/year rules, discounts and tax order, rounding ties, reversal/credit/refund eligibility, legal invoice requirements and reporting basis. Determine when multiple currencies are needed.
- Choose browser printing first or approve direct PDF consistency work. Define which export formats and revision histories matter.
- Confirm reminder latency expectations, supported devices, content privacy and whether optional closed-app service is worth its operational burden. No paid services by default.
- Decide whether the existing Groq protocol SDK should remain or be replaced by a small Groq-only HTTP client in a separately justified change. Current production traffic uses Groq.
- Optional GitHub sync must remain read-only with separately authorized permissions. Future publication or repository creation requires explicit scope.
