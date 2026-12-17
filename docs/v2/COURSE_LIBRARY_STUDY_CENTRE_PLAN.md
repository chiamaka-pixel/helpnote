# Follow-up: Education Course Library & Study Centre (proposed, not implemented here)

Goal: keep school materials, academic level, sessions, semesters, courses, exam schedule and revision in HelpNote. Existing course records continue to own academic metadata. Add an owner-private material library with PDF/image/text imports, safe uploads, extracted editable text and optional attachment associations to the same course. Browser PDF extraction and OCR are reused from Document Scanner; disclose OCR ambiguity, especially handwriting, and preserve originals and provenance. Private file storage must use owner-qualified policies and short-lived authenticated signed URLs; validate MIME/signatures, file size, page count, ownership, quotas and backups before release.

No additional AI or paid model is required for:
- Search, highlights, bookmarks, material indexing, course-level revision progress.
- Human-reviewed question bank (multiple-choice/true-false/short answer with explicit answer keys and source-page links).
- Rule-based candidate flashcards from marked definitions, key terms and headings; cloze prompts from selected text; shuffle pre-authored questions and known distractors. Do not invent answer keys, infer unsupported facts or claim generated questions are exam predictions. Require manual review before adding candidates to the bank.
- Spaced repetition and active recall based on saved due dates and user confidence; deterministic exact-match or answer-key grading where appropriate, self-grading for open responses.
- Past-question and answer import; manually record errors and revise weak topics. Reuse canonical Notes, Tasks and Calendar rather than creating duplicate systems.

Limits: semantic question generation, reliable natural-language answer explanations and automatic summarization of complex PDFs cannot be reliably achieved with only simple rules. Keep optional AI separate, off by default; do not add paid services. Initial implementation should support a manually verified question bank plus deterministic cloze/flashcards, then private files after Storage and restore tests. No hosted database changes without approval.
