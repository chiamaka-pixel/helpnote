# HelpNote design system

HelpNote is a calm, focused, personal workspace. Its visual identity uses near-black surfaces, editorial typography, generous section spacing and fine dividers. The supplied Turnly direction informed the composition. The reference URL was unavailable during implementation. [Turnly reference](https://listen-2-pyrg.onrender.com/)

## Brand

- Product name **HelpNote**. Visual wordmark **helpnote.**, set in the interface font at 26 px, weight 750, with tight tracking and a muted period.
- The outlined SVG mark pairs a folded page with three ruled lines. Use the mark and wordmark together where space permits. Use the standalone mark at compact sizes with an accessible name for its containing control or link.
- Brand statement **Everything on your mind. One place to put it.**
- The reusable brand components live in [`src/components/brand.tsx`](../src/components/brand.tsx). The favicon uses the same drawing on a dark tile. [SVG icon](../src/app/icon.svg)

## Colour

Use semantic tokens from [`src/app/globals.css`](../src/app/globals.css). Tailwind exposes background, foreground, surface, elevated, muted and border utilities backed by the same theme.

| Role | Token | Dark | Light |
| --- | --- | --- | --- |
| Canvas | `--canvas` | `#080808` | `#FAFAFA` |
| Surface | `--surface` | `#121212` | `#FFFFFF` |
| Elevated surface | `--elevated` | `#1C1C1C` | `#F0F0F0` |
| Hover surface | `--hover` | `#222222` | `#EDEDED` |
| Pressed surface | `--pressed` | `#303030` | `#DFDFDF` |
| Decorative border | `--border` | `#292929` | `#E2E2E2` |
| Strong decorative border | `--border-strong` | `#404040` | `#C5C5C5` |
| Interactive boundary | `--control-border` | `#797979` | `#838383` |
| Primary text | `--text` | `#F5F5F5` | `#111111` |
| Secondary text | `--text-secondary` | `#A1A1A1` | `#666666` |
| Muted text | `--text-muted` | `#8F8F8F` | `#686868` |
| Primary action | `--primary` / `--on-primary` | `#F5F5F5` / `#080808` | `#111111` / `#FFFFFF` |
| Primary hover | `--primary-hover` | `#E1E1E1` | `#272727` |
| Primary pressed | `--primary-pressed` | `#CCCCCC` | `#3B3B3B` |
| Focus indicator | `--focus` | `#DDDDDD` | `#3D3D3D` |
| Disabled text and fill | `--disabled` / `--disabled-surface` | `#969696` / `#222222` | `#767676` / `#EDEDED` |
| Text selection fill and text | `--selection` / `--on-selection` | `#454545` / `#F5F5F5` | `#D8D8D8` / `#111111` |

| Status token | Dark text / surface | Light text / surface |
| --- | --- | --- |
| `--success` / `--success-surface` | `#9DD4AE` / `#1B2B21` | `#245D38` / `#E9F4EC` |
| `--warning` / `--warning-surface` | `#EAC378` / `#302719` | `#6A4B12` / `#FCF2DD` |
| `--error` / `--error-surface` | `#FDA9A5` / `#371F20` | `#8E3232` / `#FBECEC` |
| `--recording` / `--recording-surface` | `#FFB3BF` / `#351F28` | `#8E2D4B` / `#FAEAF0` |
| `--information` / `--information-surface` | `#AFCAE1` / `#202A33` | `#2B536D` / `#E9F1F7` |

Muted text was adjusted from the proposed `#808080` and `#757575`. Its minimum contrast across canvas, surface, elevated and hover is **4.92:1** in dark and **4.76:1** in light. Interactive boundaries achieve **3.65:1** and **3.24:1** on the same surfaces. Status text and its paired tint reach at least **6.89:1**. Keep functional colour in badges, alerts and states where it conveys meaning alongside text or an icon.

## Typography

The interface uses `ui-sans-serif, system-ui, "Segoe UI", sans-serif`. The reading stack uses the same faces at a 1.7 line height and a proposed 65-character measure for long-form editing. Timestamps and durations use `ui-monospace, "Cascadia Mono", Consolas, monospace`. System stacks keep the build independent of font requests.

| Role | Token | Size | Weight and line height |
| --- | --- | --- | --- |
| Display | `--type-display` | 40–64 px | 650, 1.0 |
| Page title | `--type-page` | 28–40 px | 650, 1.18 |
| Section | `--type-section` | 20–24 px | 650, 1.18 |
| Body | `--type-body` | 16 px | 400, 1.55 or 1.7 for reading |
| Secondary | `--type-secondary` | 14 px | 400, 1.55 |
| Label | `--type-label` | 14 px | 600, 1.3–1.55 |
| Caption | `--type-caption` | 12 px | 400, 1.55 |
| Monospace | `--type-mono` | 13 px | 400, 1.55 |

Use display type sparingly. Page and section roles provide the hierarchy for functional interfaces. Display tracking is `-.065em` and heading tracking is `-.035em`.

## Spacing and layout

- The 4 px scale provides 4, 8, 12, 16, 20, 24, 32, 40, 48 and 64 px. Use 8–16 px for internal control spacing, 16 px between form fields and 24 px between navigation items. The preview uses 16 px gutters and 40 px section padding on narrow screens, moving to 32 px and 64 px at 768 px.
- Content is capped at 1120 px plus gutters. At 528 px, the sample form and feedback examples gain columns. At 768 px, section titles can sit beside their examples. At 1024 px, widen the editorial title column. Keep the reading order intact as columns collapse.
- Future shell tokens provide a 240 px expanded sidebar, a 64 px collapsed sidebar and a 64 px header.
- Use 6 px radii for controls, 8 px for panels and 4 px for the checkbox mark. Use pill radii for primary actions, badges and switch tracks. Keep list and section structure legible with rules and whitespace.

## Appearance

Dark is the initial mode. The native Appearance select offers Dark, Light and System. A short script in the document head reads `helpnote-appearance` from local storage before paint. The root's initial server value is dark and its theme attribute is the pre-hydration override. React reserves space for the select and reveals it with the correct value after hydration. A change applies immediately and persists when storage is available. Open preview controls synchronize across tabs through storage events.

System mode follows live OS changes through CSS `color-scheme` and `light-dark()`. The appearance tokens target current browsers with `light-dark()` support. Theme changes swap text and fills together to keep contrast while switching. The select works before sign-in. The workspace applies the saved account preference after authenticated loading and persists changes to the account while applying them immediately in the browser.

## Reusable components

| Group | Primitives and conventions |
| --- | --- |
| Buttons | Primary, secondary, outline, ghost and destructive. `IconButton` requires an accessible name. Loading indicates busy state, blocks activation and preserves focus. Disabled buttons use the native `disabled` attribute. |
| Fields | Text input, textarea, native single select, label, description, validation error, checkbox and switch. Pair text controls with a label and link hint and error text through `aria-describedby`. Mark invalid controls with `aria-invalid`. |
| Feedback | Neutral and status badges, horizontal or vertical separator, empty state, skeleton and alert. Hide visual skeleton bars from assistive technology and name the surrounding loading state. Use live announcement for newly surfaced alerts when needed. |
| Overlays | Radix provides dialog modality, focus trapping and restoration, dropdown navigation and dismissal, and hover/focus tooltips. Use named dialog titles, meaningful item labels and tooltip text as a supplement to the trigger's accessible name. |

## Interaction and accessibility

- Use 44 px minimum hit targets for buttons, form controls and menu items. Keyboard focus uses a 2 px ring with a 3 px offset. Menu focus is drawn inside the highlighted item.
- Hover and pressed surfaces distinguish pointer states. Forms preserve native keyboard behaviour. Space toggles a checkbox or switch. Dialogs and menus close with Escape and return focus to the trigger. Dialogs also have visible dismissal controls.
- Use 140 ms for control transitions and 180 ms for overlay entrance. Reduced motion suppresses animated loading indicators, overlay entrances and pressed movement. The visual indicators remain available in their static states.
- Keep the section order, labels and status understandable without colour. The preview passes automated axe checks and is exercised with keyboard input. Test actual content and new component compositions as they are built.

Run `npm.cmd run dev` and open [localhost:3000/design-system](http://localhost:3000/design-system). The samples use temporary in-page interactions and the appearance control uses local storage. The production preview URL returns HTTP 404.
