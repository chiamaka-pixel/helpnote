# Information architecture

## Proposed Career navigation

| Context | Local views |
| --- | --- |
| `/career` | Dashboard, quick capture and action queues |
| Jobs | Opportunities, applications (list, table, Kanban, detail and timeline), interviews, assessments and placements |
| People | Organizations, contacts and outreach with conversation timeline |
| Documents | Professional profile, CV library/editor/preview, letters, templates and private file library |
| Events | List, calendar, registrations, event detail and sessions, hackathons, programmes and discovery sources |
| Development | Achievements, certifications, goals, private portfolio and history |

Use nested detail routes, breadcrumbs and preserved return filters. Open canonical records from Education, Projects and Events. Expose destinations as their flows ship. Provide keyboard and touch board moves, useful focus, reduced motion, readable previews and narrow layouts in both purple and indigo themes.

## Workspace navigation

The V2 primary rail switches between Personal, Career & Growth, and Business & Software Studio. The contextual sidebar uses the selected workspace's implemented routes. Personal contains planning and knowledge capture, Career & Growth contains career, education and networking tools, and Business & Software Studio contains software Projects, business and freelance tools. Search, capture, reminders and settings are shared. The rail and contextual sidebar occupy separate desktop columns. Mobile uses a drawer. The following group descriptions describe functional boundaries within the workspaces.

Use three expandable sidebar groups and keep Overview, Search, Capture and Settings immediately reachable. Mobile uses a short Overview, Capture, Search and More navigation with group destinations in a keyboard-accessible drawer. Show only shipped modules. Preserve direct URLs and selected-record deep links.

| Group | Areas and contextual navigation |
| --- | --- |
| Workspace | Overview; Personal with Today, Calendar, Goals, Habits and Review; Knowledge Base with Notes, Voice Notes and Scanner. Search and Capture stay global. |
| Work | Projects with list/board and project tabs; Freelance with Clients, Engagements, Documents and Time; Finance with Personal, Freelance and Product views. |
| Growth | Career uses local navigation. Developer Toolkit offers Stack, Skills and Snippets. Education offers Academics, SIWES and Learning Plans. |
| Utility | Settings, privacy, appearance, preferences and export. |

Keep current route paths while arranging them under groups. Put project list and boards under `/projects`, detail under `/projects/[id]`, and section tabs under that detail where deep links matter. `/notes`, `/voice-notes`, `/scanner` and `/tasks` retain bookmarks. Task lists filter the same task entities used by Planner and projects. Breadcrumbs restore parent context without making a separate copy of a record.

Overview prioritizes today, overdue, upcoming and quick capture. Load section summaries separately so unavailable invoice or learning data cannot take the workspace down. Store section order/visibility as an allowlisted preference. Quick actions for a context default to that project or client and allow explicit changes. Search results show their owning module and retain filters when the owner returns. See [design guidelines](DESIGN_AND_UX_GUIDELINES.md).
