# Design and UX guidelines

Use the approved HelpNote V2 reference for the interface. Dark uses charcoal canvas and layered surfaces, purple and indigo actions, and a restrained purple ambient field. Light uses warm violet neutrals with the same accent family. The app loads DM Sans and DM Mono with local Next.js fonts. Use stronger secondary and muted text colors than the prototype where contrast needs improvement. [Approved reference](../../design/references/helpnote-v2-approved-design.html)

Keep the independent workspace rail visible on desktop when the contextual sidebar is collapsed. On smaller screens use a keyboard-accessible drawer with the workspace switcher, current navigation and appearance setting. Show only usable destinations. Dashboard rows, statistics and empty states come from the workspace's actual records.

- Start with a concise project overview. Keep long documentation and advanced actions behind grouped sections, tabs, and contextual menus. Focus follows route/dialog changes predictably.
- Pair icons and colors with labels. Use visible focus, consistent interactive targets, semantic headings and landmarks, accessible dialogs and native form controls where possible. Support reduced motion and keyboard alternatives for Kanban moves.
- On phones, keep critical actions in reach. Allow wrapping or a deliberate scroll region for tables. Preserve active drawer/tab selection, focus return and logical reading order.
- Show loading, empty, validation, retry, conflict, archived and offline/unsaved states. Announce save changes politely without speaking on every keystroke. Distinguish local drafts from persisted captures. Offer undo on safe archival and preview irreversible exports.
- Use text for stage and progress rules. Unknown baseline displays “Progress not measured”. Extend the current visual language using real records or clearly labelled fixture content during tests.

Acceptance uses keyboard-only, screen-reader spot checks, reduced-motion and both themes at phone and desktop widths. Test 320 CSS px reflow, zoom, focus order and interactive status announcements.
