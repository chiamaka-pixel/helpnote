# CV Studio specification

## Profile and library

Maintain one editable professional profile with full and preferred name, title, contact, location, website, portfolio, LinkedIn and GitHub. Store multiple owner-authored summaries and objectives, dated employment, volunteer experience, memberships, languages and reference details. Select verified or explicitly owner-entered education, skills, employment, achievements, certifications, freelance engagements, hackathon participation and Projects as appropriate. Keep technical, administrative, customer service, healthcare and HMO experience distinguishable. A source link and evidence status support review. Skill selection, dates and qualifications require owner input. The full profile remains private and only chosen fields enter a CV.

Create a blank CV, copy an existing draft or revision, start from chosen profile content, tailor to a role, import a private file or use an editable template. Maintain library search, filters, archive/restore, title, target role, editable category, template, version, created/updated times, draft state, private notes and linked opportunities/applications. Optional labels cover engineering specializations, SIWES and internship, IT support, QA, customer service, front desk, HMO, healthcare, administration, freelance and general roles. No arbitrary version count beyond approved storage and document bounds.

## Editing, tailoring and import

The editor supports directly editing contact text, summaries, entries, bullets, section names, custom sections, visibility, and reorder via buttons or keyboard as well as pointer. Offer explicit selection of profile items and a comparison before refreshing changed source data. Save drafts with a revision token, preserve unsaved input when a write fails and reject stale edits. Preview and export the same approved content and order. Let the owner choose type, spacing, margins and template within supported options.

Tailoring opens a saved job description alongside a working copy. Use explicit skill and qualification checklists, missing requirement indicators, selected experience/projects, completeness and contact checks, length indicators and transparent token/keyword overlap. Treat aliases as approved mappings and show ambiguity. Token overlap neither certifies a qualification nor predicts hiring. Save the copy as a new version and retain the base.

Upload an existing PDF or DOCX to the private library when approved. Try browser PDF.js text or browser OCR on scanned pages, and evaluate a bounded open-source DOCX extractor that treats content as inert. Keep source bytes, extraction and owner-approved structured fields distinct. Provide editable text and manual mapping with a difference review before applying any profile changes. Provide manual paste or entry for failed extraction or unsupported files. Heavy workers and office parsers are lazy-loaded inside the import path.

## Revision and submission invariants

| Record | Behavior |
| --- | --- |
| CV or letter | Stable owner ID and mutable draft with lock version. Define an ordered schema for sections/items, selected source IDs and contact fields. Validate content and size server-side. |
| Published version | Explicit save copies materialized selected content, ordering, visibility, template and layout settings into immutable JSON with schema/template version, parent ID and monotonically allocated revision. Client retries reuse a stored request ID. Owner refresh or duplicate creates a new draft or revision. |
| Submission | An explicit action records one dated application submission and joins the exact CV revision, letter revision and supporting file versions sent. If the draft needs a revision, create it in the same transaction after owner review, with composite owner FKs and restrictive deletes. Log later submissions as new rows. Preserve selected content and, when exact bytes matter, attach the archived exported artifact and digest. |
| Archive and restore | Hide the parent from active lists while historical references continue to resolve. Reviewed purge follows document retention decisions and protects referenced revisions and artifacts. |

Use the same snapshot and print layout for preview and PDF. Begin with authenticated no-store print HTML using local fonts, A4 page boundaries, page count and overflow review, selectable text and readable headings. Validate print output on supported browsers and use a client PDF generator only if needed for direct layout consistency. Test margins, Unicode, links, page breaks and text order. Provide minimal, traditional corporate, modern professional, technical developer, graduate/internship and single-column ATS-oriented layouts in slices. Printed pages have independent colors and typography. ATS compatibility and acceptance remain uncertain. DOCX follows an open-source feasibility and compatibility review in Word and a free reader.

## Acceptance

Test manual profile edits, blank/profile/duplicate/template/role CV creation, import with editable extraction, section changes and reordering with keyboard, template changes, A4 preview, selected-only PDF with text extraction, DOCX if delivered, meaningful validation errors, immutable submission after upstream edits, repeat submission idempotency, snapshot access isolation and synthetic mobile/reduced-motion review. [Career documents](CAREER_DOCUMENTS_AND_ACHIEVEMENTS_SPECIFICATION.md)
