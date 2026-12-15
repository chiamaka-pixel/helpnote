# Repository mapping

Authenticated GitHub metadata was collected on 2026-12-15. Confirmed mappings require corroboration from the checkout origin and implementation or tracked project evidence. A probable or ambiguous match requires owner approval before linking. “No repository found” is limited to the audited locations and repositories. “Unable to verify” indicates local or related evidence without sufficient repository identity.

## Confirmed and candidate relationships

| Repository | Mapping | Confirmed checkout or location | Basis |
| --- | --- | --- | --- |
| [-schoolhub](https://github.com/chiamaka-pixel/-schoolhub) | P05 · Confirmed | `schoolhub` | Origin and head agree. Backend models and Django migrations match the school workspace. |
| [birthday-message-](https://github.com/chiamaka-pixel/birthday-message-) | Excluded candidate | None matched | Static birthday message source does not establish wishlist identity. |
| [birthday-wishlist](https://github.com/chiamaka-pixel/birthday-wishlist) | P08 · Confirmed | `birthday-wishlist-nextjs` | Origin and head agree. Payments and analytics routes corroborate. |
| [dispatchpro](https://github.com/chiamaka-pixel/dispatchpro) | P06 · Confirmed | `dispatchpro` | Origin and head agree. Delivery jobs and event models corroborate. |
| [goodysleek-birthday-wishlist](https://github.com/chiamaka-pixel/goodysleek-birthday-wishlist) | P08 · Ambiguous alternate | None matched | Separate admin, visits and wishes routes and different homepage. |
| [helpnote](https://github.com/chiamaka-pixel/helpnote) | P02 · Confirmed | `helpnote` (current root) | Origin and historical v1 tag agree. Local v2 branch has additional workspace code. |
| [kenheart](https://github.com/chiamaka-pixel/kenheart) | Excluded candidate | None matched | Relationship theme does not establish Julia & Kenneth identity. |
| [kora-and-thread](https://github.com/chiamaka-pixel/kora-and-thread) | P07 · Confirmed | `kora-and-thread` | Origin and head agree. Catalog, order and review code corroborate. |
| [learniin](https://github.com/chiamaka-pixel/learniin) | Excluded candidate | None matched | Education theme alone does not establish SkillRoute identity. |
| [medinexa](https://github.com/chiamaka-pixel/medinexa) | Excluded candidate | None matched | Healthcare theme does not establish MedLink or another approved identity. |
| [opay-clone](https://github.com/chiamaka-pixel/opay-clone) | Excluded candidate | None matched | Payment theme alone does not establish PayFlow identity. |
| [portfolio](https://github.com/chiamaka-pixel/portfolio) | P01 · Probable | None matched | Static portfolio source and README. Active version and local checkout unconfirmed. |
| [schoolhub-frontend](https://github.com/chiamaka-pixel/schoolhub-frontend) | P05 · Confirmed | `schoolhub/schoolhub-frontend` | Independent origin and head agree. Timetable and school views identify the frontend. |
| [tech-creator-studio](https://github.com/chiamaka-pixel/tech-creator-studio) | P04 · Confirmed | `tech-creator-studio` | Origin and creator project models agree. Local HEAD `573f6e0` differs from remote. |
| [tgadget-store](https://github.com/chiamaka-pixel/tgadget-store) | P18 · Confirmed | `gadget-store` | Origin and head agree, backed by retail and order model evidence. |

Unless noted, confirmed checkouts are under the previous development root. Seven projects have eight confirmed GitHub links. Hotel Booking Marketplace (P03) is **ambiguous locally** and its repository is **unable to verify**. The legacy hotel server supports booking, rooms, users, and reviews, but marketplace lineage and rights are unresolved. Julia & Kenneth (P23) has a **probable local checkout**, and the GitHub link is **unable to verify**. The other 15 projects with no confirmed or candidate relationship have **no repository found** in the audited scope. HMOTrack and ClaimWise Health remain distinct until the owner supplies evidence. See the full [missing repository plan](MISSING_REPOSITORIES_PLAN.md).

## GitHub metadata at audit time

| Repository | Visibility | Default branch | Observed commit and UTC date | README | GitHub languages | Homepage or prior deployment reference |
| --- | --- | --- | --- | --- | --- | --- |
| [-schoolhub](https://github.com/chiamaka-pixel/-schoolhub) | public | `main` | [`6aa2246`](https://github.com/chiamaka-pixel/-schoolhub/commit/6aa2246bde67427d6e23d7352db16372cdf8e36a) · 2026-12-08 | README.md | Python, PowerShell, Shell | None listed |
| [birthday-message-](https://github.com/chiamaka-pixel/birthday-message-) | private | `main` | [`a2032f9`](https://github.com/chiamaka-pixel/birthday-message-/commit/a2032f967957495d5ce28f84d2c93ae18f604822) · 2025-03-20 | Unavailable | HTML, CSS, JavaScript | None listed |
| [birthday-wishlist](https://github.com/chiamaka-pixel/birthday-wishlist) | public | `main` | [`eca9241`](https://github.com/chiamaka-pixel/birthday-wishlist/commit/eca92416085777e0443688a972bbd1f8a8d05e45) · 2026-11-22 | README.md | TypeScript, CSS, JavaScript | [Homepage](https://birthday-wishlist-phi-indol.vercel.app) |
| [dispatchpro](https://github.com/chiamaka-pixel/dispatchpro) | public | `main` | [`01d0fbe`](https://github.com/chiamaka-pixel/dispatchpro/commit/01d0fbe303311bd674b78bbff769d606d1ccbbd4) · 2026-12-08 | Unavailable | Python, TypeScript, CSS, JavaScript | [Homepage](https://dispatchpro-one.vercel.app) |
| [goodysleek-birthday-wishlist](https://github.com/chiamaka-pixel/goodysleek-birthday-wishlist) | public | `main` | [`a0d4f7a`](https://github.com/chiamaka-pixel/goodysleek-birthday-wishlist/commit/a0d4f7a14cf7f64c7ccac6a12448f157541e385e) · 2026-11-25 | README.md | TypeScript, CSS, JavaScript | [Homepage](https://goodysleek-birthday-wishlist.vercel.app) |
| [helpnote](https://github.com/chiamaka-pixel/helpnote) | private | `main` | [`201a224`](https://github.com/chiamaka-pixel/helpnote/commit/201a224b8d56a2b86dc82e3f4eb81f342c179610) · 2026-12-15 | README.md | TypeScript, CSS, PLpgSQL, JavaScript | [Prior v1 deployment](https://helpnote.vercel.app) |
| [kenheart](https://github.com/chiamaka-pixel/kenheart) | private | `main` | [`5d879a2`](https://github.com/chiamaka-pixel/kenheart/commit/5d879a2495a30ad7848f8800981f32210438b832) · 2025-08-24 | README.md | HTML, JavaScript, CSS | None listed |
| [kora-and-thread](https://github.com/chiamaka-pixel/kora-and-thread) | public | `main` | [`a201097`](https://github.com/chiamaka-pixel/kora-and-thread/commit/a201097174e7d7834cdb909f109e957040b7caef) · 2026-12-09 | README.md | Python, TypeScript, CSS, HTML, Shell, Procfile | [Homepage](https://kora-and-thread.vercel.app) |
| [learniin](https://github.com/chiamaka-pixel/learniin) | private | `main` | [`1e93bd2`](https://github.com/chiamaka-pixel/learniin/commit/1e93bd2751599f434df6b77c86c2520842c31c76) · 2025-08-12 | README.md | HTML | None listed |
| [medinexa](https://github.com/chiamaka-pixel/medinexa) | private | `main` | [`9b90e79`](https://github.com/chiamaka-pixel/medinexa/commit/9b90e798339aed20e36cf7077e9ee622c29de7ad) · 2025-08-12 | README.md | HTML, JavaScript, CSS | None listed |
| [opay-clone](https://github.com/chiamaka-pixel/opay-clone) | private | `main` | [`7a54150`](https://github.com/chiamaka-pixel/opay-clone/commit/7a54150181156b1bffc37a197a99d374e534836e) · 2025-07-08 | README.md | None returned | None listed |
| [portfolio](https://github.com/chiamaka-pixel/portfolio) | private | `main` | [`94b690c`](https://github.com/chiamaka-pixel/portfolio/commit/94b690c7aae0b4c03ab6ca55c5f61bc08b253852) · 2025-06-30 | README.md | CSS, HTML | None listed |
| [schoolhub-frontend](https://github.com/chiamaka-pixel/schoolhub-frontend) | public | `main` | [`85cc7f7`](https://github.com/chiamaka-pixel/schoolhub-frontend/commit/85cc7f7ef9fca8551eea78c78cd8ee5a8d082f96) · 2026-12-08 | README.md | TypeScript, CSS, JavaScript, HTML | None listed |
| [tech-creator-studio](https://github.com/chiamaka-pixel/tech-creator-studio) | private | `main` | [`5472d55`](https://github.com/chiamaka-pixel/tech-creator-studio/commit/5472d553fe5071261416f18c72e7b89821ea5999) · 2026-11-03 | README.md | HTML, Python, JavaScript, Batchfile | None listed |
| [tgadget-store](https://github.com/chiamaka-pixel/tgadget-store) | private | `main` | [`c023214`](https://github.com/chiamaka-pixel/tgadget-store/commit/c02321443c6ff33c3d93d4a8e30820d012e44da6) · 2026-12-12 | README.md | Python, HTML | None listed |

The repository endpoints returned no published GitHub Release objects or deployment records for these entries. HelpNote has a [v1.0.0 Git tag](https://github.com/chiamaka-pixel/helpnote/tree/v1.0.0). Homepage URLs do not establish that the matching commit is running there. The mapping audit made no authenticated hosted application requests.
