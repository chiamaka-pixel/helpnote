# HelpNote product specification

HelpNote gives one owner a private place to capture ideas, plan work, turn recordings into searchable text and recover information later.

## Product scope

| Area | Required behavior |
| --- | --- |
| Authentication | The provisioned owner can sign in, sign out and recover access. Unauthenticated visitors can reach the sign-in and recovery flows. Workspace routes and data are private. |
| Dashboard | Show actionable tasks, active projects and recent activity using saved workspace data. Provide direct entry points to capture a note, task or recording. |
| Notes | Create, edit, reopen and delete rich-text notes. Support headings, paragraphs, formatted text, links, lists and interactive checklist items. Persist checklist state with the note. |
| Tasks | Create, update, complete, reopen and delete tasks. Support due dates and an optional project. Make open and completed work easy to find. |
| Projects | Create and maintain projects, see their related tasks and notes, and archive completed projects while retaining their history. |
| Voice | Record with the owner's permission, preview the audio, then choose whether to save it and request transcription. Show processing, completion and failure states. Allow a failed transcription to be retried and recordings to be deleted. |
| Global search | Search saved notes, tasks, projects and transcripts. Identify the result type and link to the original item. Provide empty and no-result states. |
| Settings | Provide account, session and workspace preferences, including a usable time-zone setting for due dates and activity. |

## HelpNote v2 product direction

The private Career and Professional Growth plan covers job search and outreach, shared contacts and organizations, CV Studio, career documents, events, hackathons and SIWES. Calendar, tasks, notes, projects and future Finance records span contexts within the same workspace. Career functionality is proposed. [Master specification](v2/MASTER_PRODUCT_SPECIFICATION.md) · [Career workspace](v2/CAREER_AND_CV_SPECIFICATION.md)

## Product-wide acceptance criteria

- The owner can use core workflows on desktop and mobile with keyboard and touch input where supported.
- Saved changes survive reload and failed writes are visible with a way to recover. Destructive actions have a confirmation or recovery path.
- The interface distinguishes an empty workspace, a loading view and an operation failure.
- Only the owner can retrieve or mutate workspace data. Audio is sent to the transcription provider when the owner requests transcription.
- Notes and checklists are documents. Tasks have their own lifecycle and can be linked to a project.

The first release is for one provisioned owner. Collaboration, public sharing, self-registration and offline synchronization are outside its scope.
