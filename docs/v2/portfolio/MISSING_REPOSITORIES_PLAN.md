# Missing repository plan

These 18 projects lack a confirmed GitHub repository. The suggested repositories are private and would hold the approved scope, architecture decisions and the earliest authorized implementation. First resolve probable and ambiguous matches and recheck slug availability. Existing source and Git history should stay intact.

| Key | Original project | Suggested slug | Proposed description and purpose | Visibility | Decision before creation |
| --- | --- | --- | --- | --- | --- |
| P01 | Professional Developer Portfolio | `professional-developer-portfolio` | Maintain a developer portfolio and privacy-reviewed case studies | Private | Resolve likely existing `portfolio` repository first |
| P03 | Hotel Booking Marketplace | `hotel-booking-marketplace` | Define a multi-property booking marketplace and prototype availability | Private | Resolve legacy code identity, rights and multi-property scope |
| P09 | CareBridge | `carebridge` | Plan and validate closed-loop referral workflows | Private | Confirm permitted referral data and workflow participants |
| P10 | StockSure | `stocksure` | Plan pharmacy stock, expiry and reconciliation workflows | Private | Confirm stock sources, recall and expiry workflows |
| P11 | HMOTrack | `hmotrack` | Clarify health-insurance tracking workflows and scope | Private | Confirm administrator, beneficiary, payer and ClaimWise boundaries |
| P12 | QueueLess | `queueless` | Prototype accessible wait-list and queue operations | Private | Choose first venue, accessibility baseline and fallback |
| P13 | MedLink | `medlink` | Validate a bounded care-coordination workflow | Private | Identify intended users and overlap with CareBridge |
| P14 | NurseLife Simulator | `nurselife-simulator` | Develop educational nursing scenario and feedback prototypes | Private | Identify clinical educator and scenario review process |
| P15 | Front Desk Manager | `front-desk-manager` | Document and validate reception and visitor workflows | Private | Choose target facility and visitor data retention |
| P16 | Healthcare Management Portal | `healthcare-management-portal` | Define a role-scoped healthcare administration portal | Private | Define roles and boundaries with the other health projects |
| P17 | PayFlow | `payflow` | Validate a limited payment-tracking workflow | Private | Confirm whether the product records or moves money |
| P19 | TradeWise | `tradewise` | Prototype a clearly scoped trading or analysis workflow | Private | Decide education, simulation or execution scope |
| P21 | Music Streaming Platform | `music-streaming-platform` | Prototype audio playback using rights-cleared content | Private | Confirm catalog rights and initial delivery scope |
| P22 | SkillRoute | `skillroute` | Validate skills pathways and evidence tracking | Private | Choose target learners, assessors and proof requirements |
| P23 | Julia & Kenneth | `julia-and-kenneth` | Maintain a private event-storytelling site and approved media | Private | Confirm checkout identity, media consent and publication scope |
| P24 | BetSense | `betsense` | Prototype responsible sports analytics with licensed data | Private | Confirm intended use, age restrictions, jurisdiction and data license |
| P20 | Car E-commerce Website | `car-e-commerce-website` | Validate vehicle discovery and dealer enquiry flows | Private | Confirm inventory source and marketplace versus dealer scope |
| P25 | Employee Appraisal Management System | `employee-appraisal-management-system` | Design employee review, sign-off and appeal workflows | Private | Confirm HR owner, review cycle and employee data rules |

## Proposed initial files

- `README.md` for product purpose, status, license notes and evidence links
- `.gitignore` covering private configuration, exports and generated files
- `docs/PROJECT_BRIEF.md`
- `docs/PRODUCT_REQUIREMENTS.md`
- `docs/SYSTEM_ARCHITECTURE.md`
- `docs/DEVELOPMENT_ROADMAP.md`

Each [project package](README.md) supplies the relevant starting documentation. Select a license and review privacy and ownership before extracting history or sharing any repository.
