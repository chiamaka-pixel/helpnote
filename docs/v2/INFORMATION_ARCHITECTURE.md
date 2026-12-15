# Information architecture

Use three expandable sidebar groups and keep Overview, Search, Capture and Settings immediately reachable. Mobile uses a short Overview, Capture, Search and More navigation with group destinations in a keyboard-accessible drawer. Show only shipped modules. Preserve direct URLs and selected-record deep links.

| Group | Areas and contextual navigation |
| --- | --- |
| Workspace | Overview; Personal with Today, Calendar, Goals, Habits and Review; Knowledge Base with Notes, Voice Notes and Scanner. Search and Capture stay global. |
| Work | Projects with list/board and project tabs; Freelance with Clients, Engagements, Documents and Time; Finance with Personal, Freelance and Product views. |
| Growth | Career with Profile, CVs, Applications and Portfolio; Developer Toolkit with Stack, Skills and Snippets; Education and Learning with Academics, SIWES and Learning Plans. |
| Utility | Settings, privacy, appearance, preferences and export. |

Keep current route paths while arranging them under groups. Put project list and boards under `/projects`, detail under `/projects/[id]`, and section tabs under that detail where deep links matter. `/notes`, `/voice-notes`, `/scanner` and `/tasks` retain bookmarks. Task lists filter the same task entities used by Planner and projects. Breadcrumbs restore parent context without making a separate copy of a record.

Overview prioritizes today, overdue, upcoming and quick capture. Load section summaries separately so unavailable invoice or learning data cannot take the workspace down. Store section order/visibility as an allowlisted preference. Quick actions for a context default to that project or client and allow explicit changes. Search results show their owning module and retain filters when the owner returns. See [design guidelines](DESIGN_AND_UX_GUIDELINES.md).
