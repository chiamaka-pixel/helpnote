# Career and CV specification

The professional profile stores the owner’s name, contact details, location, title, summary and objectives, plus selected professional links. Manage dated employment (organization, title/type, responsibilities and evidenced achievements), education (institution, field, qualifications and dates), certifications (issuer, credential link, dates/expiry) and skills. Reference Education and Developer Toolkit where available. Support separately entered past qualifications. Restrict access to profile and outputs.

## Connected career workspace

The Career dashboard prioritizes upcoming application deadlines, follow-ups, interviews, assessments, event registrations, submissions and certificate expiries. Date and career-category filters drive persisted counts for saved opportunities, applications this week/month/by category, pending responses, shortlists, rejection, offers and acceptance. Show recent outreach, contacts, internship leads, CVs, events/hackathons, goals and achievements on demand. Empty states provide a capture or creation action. The Events dashboard has its own time window and registration/preparation filters.

- [Job opportunities, applications and outreach](JOB_SEARCH_AND_OUTREACH_SPECIFICATION.md)
- [Professional contacts and organizations](PROFESSIONAL_NETWORKING_SPECIFICATION.md)
- [CV Studio and submission snapshots](CV_STUDIO_SPECIFICATION.md)
- [Career documents, achievements and goals](CAREER_DOCUMENTS_AND_ACHIEVEMENTS_SPECIFICATION.md)
- [Tech events, hackathons and programmes](TECH_EVENTS_AND_OPPORTUNITIES_SPECIFICATION.md)

Extend indexed, owner-scoped global search to titles and appropriate text from organizations, contacts, jobs/applications, outreach and selected conversation notes, interviews/assessments, CV titles, letters, document metadata, events/programmes, certifications and achievements, plus linked canonical Notes and Tasks. Return bounded result types and link to their detail routes. Make sensitive fields opt-in or excluded pending approval. Use source queries within RLS and keep private index and export reads out of shared caches. Make PDF, Markdown, CSV or JSON exports selective by record and section. For interviews offer Markdown or PDF, and for the entire Career workspace offer scoped activity summaries and JSON backups. Require explicit inclusion of personal or contact details.

## CV authoring and export

1. Choose a template and selected employment, education, certifications, skills and projects. Write tailored summaries and reorder/hide sections.
2. Preview the editable draft. Saving a version takes an immutable versioned snapshot of approved selected content and ordering. An explicit refresh shows upstream differences before applying. Duplicate to a new draft.
3. Export only a chosen draft or revision. Start with browser print CSS, a single-column ATS-friendly template with selectable text, simple typography, logical reading order and predictable page breaks. Use an authenticated print route with no-store and no third-party assets. Preview using synthetic long names, long bullets and Unicode.
4. Evaluate an open-source client PDF generator only if consistent direct-download layout is needed. Test embedded fonts and check text extraction, order, wrapping, page breaks and file size. DOCX is later and should preserve headings and text, with compatibility tests in Word and a free reader. No AI generation.

Templates can support software engineering, industrial training, freelance, hospital administration and general applications. Template selectors imply no qualification. Cover letters use editable text with versioning and optional PDF. The application tracker stores organization, role, description/link, dates/status/interview, exact CV/letter version, reminders, notes and outcome. Portfolio entries cite existing projects, include curated technology, features, screenshots, repo/deployment and case study, and keep visibility intent private until explicit export. Include review of personal identifiers and applicant data in exports.
