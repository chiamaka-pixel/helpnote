# Design and UX guidelines

Keep the Luminous Monochrome tokens and primitives from the [design system](../DESIGN_SYSTEM.md). Use true black, graphite surfaces, platinum type and restrained luminous dots in Dark. Light has equivalent readable contrast and semantic affordances. Preserve comfortable editorial hierarchy and use dense lists or tables for operational data. Reserve charts for meaningful measured data with an accessible tabular equivalent.

- Start with a concise project overview. Keep long documentation and advanced actions behind grouped sections, tabs, and contextual menus. Focus follows route/dialog changes predictably.
- Pair icons and colors with labels. Use visible focus, consistent interactive targets, semantic headings and landmarks, accessible dialogs and native form controls where possible. Support reduced motion and keyboard alternatives for Kanban moves.
- On phones, keep critical actions in reach. Allow wrapping or a deliberate scroll region for tables. Preserve active drawer/tab selection, focus return and logical reading order.
- Show loading, empty, validation, retry, conflict, archived and offline/unsaved states. Announce save changes politely without speaking on every keystroke. Distinguish local drafts from persisted captures. Offer undo on safe archival and preview irreversible exports.
- Use text for stage and progress rules. Unknown baseline displays “Progress not measured”. Extend the current visual language using real records or clearly labelled fixture content during tests.

Acceptance uses keyboard-only, screen-reader spot checks, reduced-motion and both themes at phone and desktop widths. Test 320 CSS px reflow, zoom, focus order and interactive status announcements.
