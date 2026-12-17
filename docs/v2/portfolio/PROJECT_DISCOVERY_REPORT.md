# Project discovery report

## Scope and method

The audit on 2026-12-15 began at `D:/JULIA_TECH_PROJECTS` and located the previous development root at `Documents/JULIA_TECH_PROJECTS`. The current HelpNote checkout and ten relevant previous-root directories were inspected. The excluded project was seen only as a directory name. Discovery used bounded directory listings, Git HEAD and remote identity, tracked files, and selected manifests, routes, models, tests, and documentation. Unrelated applications were neither run nor changed. File presence and Git history were used as evidence of implementation and version, with no inference about live adoption or successful operation.

GitHub's authenticated owner listing returned 21 repositories. Fifteen relevant candidates and potential false matches were inspected in detail. The mapping records the eight confirmed repository relationships, version metadata, alternative candidates, and selection rationale. Deployment fields and repository homepages were recorded separately. See [GitHub repository fields](https://docs.github.com/en/rest/repos/repos?apiVersion=2022-11-28) and the [repository mapping](REPOSITORY_MAPPING.md).

## What the local search found

| Directory | Root | Evidence inspected and finding |
| --- | --- | --- |
| `helpnote` | Current | Next.js package, proxy, Supabase migrations, transcription route and v2 workspace documentation. Local v2 at `612e32d` extends the v1 release. |
| `birthday-wishlist-nextjs` | Previous | Matching origin, payment initialize/verify/callback routes, private analytics and export routes. |
| `dispatchpro` | Previous | Matching origin, PRD, frontend session adapters and backend companies, drivers, jobs and delivery event models. |
| `gadget-store` | Previous | Matching origin, tracked backend models and tests for catalog, orders and payments. A local frontend manifest and components were also observed. |
| `hotel-marketplace` | Previous | Unborn Git tree with no origin and no relevant source found. |
| `hotel-project` | Previous | Legacy application with frontend, admin, server, license and Jest files. No project-level remote. Marketplace lineage remains unresolved. |
| `Hotel-Room-Booking-System-main` | Previous | No relevant source found in the inspected location. |
| `julia-kenneth-wedding` | Previous | Vite package and React application source. No root Git remote. Other relationship-themed repos remain separate. |
| `kora-and-thread` | Previous | Matching origin, product variants, cart, wishlist, reviews, orders, checkout dependencies and tests. |
| `schoolhub` | Previous | Main backend origin and independently versioned `schoolhub-frontend` origin. Attendance, results, invoices and timetable source. |
| `tech-creator-studio` | Previous | Matching origin, Django content and video project models and local tests. Local and remote HEAD differ. |

## Evidence labels

- **Owner-confirmed or owner-reported** comes from the approved brief or earlier explicit owner verification. Reported completion retains that qualification.
- **Source-code verified** means relevant checked-in code, local source, or dependency declarations were observed. Presence of tests does not mean tests ran.
- **Repository verified** means authenticated GitHub metadata, commit or tracked file evidence. **Documentation verified** means the stated reference or plan exists.
- **Externally researched** means a named source was consulted. Industry guidance is a reference for requirements, with applicability still subject to review.
- **Proposed** means planning material. **Unverified** means evidence remains incomplete. **Unknown** means the audit found no basis to assign a value.

## Research references

Consulted on 2026-12-15. These references support design questions and acceptance criteria. Project market size, competitor rankings, user demand, regulatory applicability and licenses remain to be established per product.

- Healthcare exchange and interoperability constraints. [HL7 FHIR overview](https://hl7.org/fhir/overview.html)
- Access controls and testable web application security requirements. [OWASP ASVS](https://asvs.owasp.org/)
- Accessible queues, portals, commerce and media experiences. [W3C WCAG](https://www.w3.org/WAI/standards-guidelines/wcag/)
- Music and event-media rights questions. [WIPO copyright overview](https://www.wipo.int/copyright/en/)
- Example of jurisdiction-specific gambling software standards to investigate if the BetSense scope requires it. [UK Gambling Commission technical standards](https://www.gamblingcommission.gov.uk/licensees-and-businesses/guide/page/remote-gambling-and-software-technical-standards)
