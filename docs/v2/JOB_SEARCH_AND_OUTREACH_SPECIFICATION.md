# Job search and outreach specification

This is a proposed HelpNote Career workflow. Organization, contact, capture, date and document contracts are shared across Career, Events and Education. The owner can create, edit, search, filter, archive and restore directory, opportunity and application records.

## Capture and classification

Quick capture accepts a title or draft text, source, optional URL, short description, type, private notes and optional deadline. Preserve pasted ads, posts, emails and messages as owner-entered source text. Link existing Notes, OCR-derived notes or recordings by ID. Save an incomplete capture immediately and classify later in the shared Inbox. An explicit process action either links a chosen existing record or promotes a draft once using a request key. Show duplicate candidates based on normalized URL, organizer/company and role/title with date where available. The owner can link, keep separate, or confirm a reviewed merge with a relationship preview. Preserve source history and record IDs with archive and a resolved link while hard-merge rules are pending. No external fetch on paste.

Categories and tags are owner records. Categories have names, descriptions, order, archive and restore, with a stable scope and ID. Archived categories remain visible on existing records and can still be filtered. Seed suggestions only through an explicit idempotent action. Initial job categories include Software Development, Software Engineering, Frontend Development, Backend Development, Full-Stack Development, Web Development, Internship, SIWES / Industrial Training, IT Support, Technical Support, Quality Assurance, Customer Service, Front Desk, HMO and Health Insurance, Healthcare Administration, Administrative Roles, Freelance and Other. Opportunity types and tags remain owner-extensible. Stable domain routing semantics are separate from custom labels.

## Opportunity and application records

| Area | Owner-entered or linked data |
| --- | --- |
| Opportunity | Role, canonical company and contact, category/tags, description, industry, seniority, employment type, location down to office and remote/hybrid/onsite, qualifications, required/preferred skills, experience, responsibilities, benefits, source, discovered and verified dates, verification, deadline, application URL, related resources, private notes and interest. Use organization website by reference with a listing-specific URL where needed. |
| Compensation | Optional minimum/maximum exact decimals, currency and frequency. Unknown remains null. Validate order when both bounds exist and restrict range filters to comparable currency and frequency. |
| Application | Optional listing with role and organization for direct outreach, method/date, current status, reference and confirmation, recruiter/contact, response and follow-up dates, submitted CV/letter/attachments, interview/assessment links, offer and salary expectations, rejection feedback, final outcome, notes, communications, tasks and reminders. One listing can have multiple deliberately saved applications. |
| Employment/method examples | Full-time, part-time, contract, temporary, internship, industrial training, graduate trainee, freelance, volunteer and other. Methods include website, email, LinkedIn, job board, Instagram, WhatsApp, referral, in-person and agency, with an owner-entered other label. |

Stable lifecycle keys represent **Saved**, **Preparing application**, **Applied**, **Awaiting response**, **Shortlisted**, **Assessment scheduled**, **Assessment completed**, **Interview scheduled**, **Interview completed**, **Offer received**, **Accepted**, **Rejected**, **Offer declined**, **No response**, **Withdrawn**, and **Position closed**. A preference changes labels or board presentation while preserving keys and historical meaning. Distinguish employer rejection or closure from silence and owner decline or withdrawal. Maintain ordered dated history with previous and new state, recorded time, optional effective date, reason and related communication. Update the current state and append the event atomically with stale-edit and duplicate-request protection. Corrections retain the original event. Archive is independent of status.

Provide list and table views, persisted Kanban, detail and timeline, deadline/follow-up queues and archives. Provide a labelled move control usable by keyboard and touch, even if drag is added. Filter by category, company, location, employment type, status, application/deadline/follow-up dates, work arrangement and comparable salary. Sort by activity, application date, deadline or priority with a stable ID tie-break. Keep recent results paginated and quick navigation linked to the canonical detail.

## Outreach and conversations

Create outreach with or without a vacancy, with contact or organization, purpose and opportunity type, platform, first contact, response/follow-up dates, next action and private notes. Link actual opportunity, application, event, project and authorized documents when present. Support email, LinkedIn, Instagram, WhatsApp, phone, in person, company website, developer community and other. Examples include SIWES enquiries, referrals, CV introductions, mentorship, organizer questions, freelance prospecting and post-event follow-up.

Lifecycle keys cover **Not contacted**, **Message prepared**, **Contacted**, **Awaiting response**, **Responded**, **Interested**, **Referral provided**, **Promised follow-up**, **Declined**, **No response**, **Follow-up required**, and **Closed**. Record reasons when known and preserve dates across transitions. Conversation history includes time, direction, platform, manually entered message or response summary, attachments, next action and follow-up. A draft or copied template has no sending effect. Linking outreach to an application reuses conversations, people and tasks. See [professional networking](PROFESSIONAL_NETWORKING_SPECIFICATION.md).

## Interviews, assessments and placements

Interviews link an application, organization/role and interviewer contacts. Capture date/time/zone, meeting link or venue, format and stage, prep checklist, practice and asked questions, answers, notes, feedback, outcome, follow-ups, documents and owner-approved recordings. Formats include phone, video, physical, technical, HR, panel and final. Use canonical Notes and Tasks for preparation. Assessments link the application, instructions, required stack, start and due dates, submission URL, repository, state, feedback, review and lessons. Link or explicitly create a canonical Project for substantial work. Calendar projections and reminders refer to stable source slots.

Track technical and nontechnical internship and SIWES leads and applications in Career. Education links the same application to an optional placement, preserving unsuccessful, declined and pending attempts. Capture letters, requirements and supervisors through the shared records. [Education and learning](EDUCATION_WORKSPACE_SPECIFICATION.md)

## Acceptance

Test incomplete capture and retry, duplicate review and archive/restore, renamed categories retaining links, direct and posted applications, stable status labels and persisted board moves, dated history through stale edits, all separate outcomes, interview date rendering, contact reuse, multiple outreach and conversation records, scoped tracker CSV and outreach CSV/JSON, reminders and regression of existing project and task links.
