# Subliminal Design System

A component library and design token pipeline built for product teams. Subliminal provides a cohesive set of accessible, themeable React components backed by a Figma-driven token system — bridging design and engineering with a single source of truth.

## Stack

- **React 19** + **TypeScript**
- **Vite** — dev server and build tool
- **Token pipeline** (`design-system/build-tokens.mjs`) — turns the Figma variable export into CSS custom properties and typed TypeScript constants
- **Storybook 10** — component development environment and documentation
- **Vitest** + **Testing Library** — unit and accessibility testing
- **Chromatic** — visual regression testing

## Token Pipeline

Tokens live in Figma as four variable collections, exported with the **Subliminal Relay** plugin
(≥ 0.5.0, "Download All (.zip)"):

| Collection | Modes | What it holds |
|---|---|---|
| **Globals** | one | Primitives — colour ramps, font weights. Not emitted; Brand aliases into it. |
| **Brand** | one | **The theme.** Light and dark colour palettes, radii, sizes, border thickness, font family / weight / letter-spacing, and component-level colours and sizes (`Component/<Name>/…`). |
| **Color mode** | Lightmode, Darkmode | Intent colours (`--sds-interactive-primary-filled-background-hover`, …), each defined as a Brand colour plus an opacity, and component colours (`--sds-component-sidebar-background`, …) for larger components like SideNav and Table. |
| **Breakpoint** | XL, LG, MD, SM, XS | Font sizes, line heights, viewport — one mode per screen size. |

`npm run build:tokens` reads `design-system/src/tokens/relay-export/` and writes
`design-system/src/tokens/generated/`:

- `tokens.css` — `--sds-*` custom properties
- `typography.css` — `.sds-text--{title|subtitle|content|interactive}-{size}` classes
- `tokens.ts` — typed `var(--sds-…)` references; `fonts.ts` — font metadata

CSS names are a mechanical translation of the Figma path (`Brand/Radius/Small` → `--sds-radius-small`),
so a name in Figma predicts the name in code. Figma's px become **rem** (÷ 16) for type, sizes and
radii, so they follow the reader's browser font size. Border thickness stays px, and breakpoints are em.

**Intent colours are derived at runtime, not baked.** A hover state is
`color-mix(in srgb, var(--sds-brand-light-primary) var(--sds-mix-…, 93%), transparent)`, so
changing one Brand colour restyles every state built on it, with no rebuild.

### Themes and modes

- A **theme** is a whole Brand — every `--sds-brand-*` colour, plus radius, size, border and
  typography values — with a name you choose. Override them on `:root`, or on any element with
  `data-sds-theme="<name>"` to theme just that section.
- A theme can also restyle one component without touching the palette, through its Brand component
  hooks: `--sds-brand-component-<name>-<light|dark>-*` (e.g.
  `--sds-brand-component-sidebar-dark-background`). They're unset by default and follow the palette.
- A **mode** is a fixed axis every theme supports: light/dark. Set it with `data-sds-mode="light|dark"`
  on any element, or with `ModeProvider` (which toggles `.dark` on `<html>`).

Themes and modes nest freely. This relies on CSS `light-dark()` and `color-mix()`, so it needs
browsers from mid-2024 onward (Chrome 123, Firefox 120, Safari 17.5).

### Using your own tokens

```bash
npx sds-build-tokens --input ./subliminal-tokens.zip --output ./src/design-tokens
```

Then import the generated `tokens.css` and `typography.css` instead of the package's.

**Fonts.** `tokens.css` no longer loads any font, so installing the design system makes no request to
Google. The Brand collection's font families (Manrope and Work Sans, both open-source under the SIL
OFL) are your choice to load: either self-host them (the docs site does, from `site/public/fonts/`) or
import the optional `subliminal-design-system/fonts.css`, which loads them from Google Fonts and so
sends each visitor's IP address to Google. Without either, text uses the fallback font.

**Designer workflow:** edit variables in Figma → export with Relay → replace the files in
`design-system/src/tokens/relay-export/` → `npm run build:tokens`. The build fails, listing every
problem, rather than guessing — e.g. an intent colour that doesn't derive from Brand, a translucent
Brand colour, or a type style missing one of its five properties. The `.sds-text--*` classes are
built from the variables each Figma text style is bound to (`text-styles.json`), so re-hooking a style
to another variable in Figma changes the class.

## Components

### Actions

| Component | Status | Notes |
|---|---|---|
| `Button` | ✓ | Variants: primary, secondary, static, negative — fill styles: filled, hollow, ghost |
| `ButtonGroup` | ✓ | Grouped related buttons |
| `Stepper` | ✓ | Numeric input stepper, horizontal + vertical |

### Fields

| Component | Status | Notes |
|---|---|---|
| `TextField` | ✓ | Floating label, character counter, clear, error/success states |
| `PasswordField` | ✓ | Show/hide toggle |
| `TextArea` | ✓ | Auto-resizing, floating label, character counter |
| `SearchField` | ✓ | Standard (`type="search"`) + Autocomplete (WAI-ARIA combobox) |
| `PhoneField` | ✓ | Country selector (dial code, plus optional flags via `renderFlag`), timezone detection, numeric formatting, WCAG AA |
| `SelectField` | ✓ | Dropdown built on Menu, floating label, error/success states, WCAG AA |
| `DatePicker` | ✓ | Date / range / month / year modes, Floating UI positioning, WCAG AA |
| `TimePicker` | ✓ | 12 h / 24 h, configurable minute intervals (1·5·10·15·30), WCAG AA |
| `FileUpload` | ✓ | Drop zone + `FileUploadItem` — drag-and-drop, click-to-browse, MIME/size validation, progress |
| `Combobox` | ✓ | Filterable select — WAI-ARIA combobox pattern, keyboard navigation, WCAG AA |

### Inputs

| Component | Status | Notes |
|---|---|---|
| `Checkbox` | ✓ | Core checkbox — native `<input type="checkbox">`, free children slot, indeterminate state, WCAG AA |
| `CheckboxGroup` | ✓ | Group container — context-managed value state, select-all parent, cascading disabled, `aria-labelledby` |
| `Radio` | ✓ | Single radio item — always used inside `RadioGroup`; browser arrow-key navigation via shared `name` |
| `RadioGroup` | ✓ | `role="radiogroup"` container — controlled/uncontrolled value, cascading disabled, `aria-labelledby` |
| `Toggle` | ✓ | On/off switch — `<input type="checkbox" role="switch">`, controlled/uncontrolled, WCAG AA |
| ↳ `CheckboxIndicator` | ✓ | Visual sub-component (`InputIndicators/`) — used internally and by multi-select Menu items |
| ↳ `RadioIndicator` | ✓ | Visual sub-component (`InputIndicators/`) — used internally by `Radio` |
| ↳ `ToggleIndicator` | ✓ | Visual sub-component (`InputIndicators/`) — track + thumb, used internally by `Toggle` |
| `RatingInput` | ✓ | Star rating — radio group with hover preview, focus ring, controlled/uncontrolled, WCAG AA |
| `Slider` | ✓ | Draggable range control — single + range mode, `div[role="slider"]`, APG keyboard (Arrow/Shift+Arrow/Home/End/PageUp/PageDown), RTL-aware, `formatOptions` (Intl.NumberFormat) + `getValueText`, tooltip on `showValue=false`, WCAG AA |

### Navigation

| Component | Status | Notes |
|---|---|---|
| `Menu` | ✓ | Portal-rendered, WAI-ARIA menu pattern — action, single-select, multi-select, configure |
| `Tabs` | ✓ | WAI-ARIA Tabs — label / icon / icon-only, static variant, keyboard nav (Arrow / Home / End), controlled + uncontrolled, WCAG AA |
| `Breadcrumbs` | ✓ | WAI-ARIA nav landmark — `<a>` / `<button>` ancestor links, `aria-current="page"` on last item, overflow collapse with `maxItems`, static variant, WCAG AA |
| `Pagination` | ✓ | `<nav>` landmark — default (numbered tabs + ellipsis) + compact ("X of Y") variants, controlled/uncontrolled, configurable `siblingCount` + `boundaryCount`, WCAG AA |
| `Link` | ✓ | Text link — 4 sizes, `inline` (always underlined, WCAG 1.4.1) vs standalone, `external` (new tab, `rel="noopener noreferrer"`, translatable announcement, RTL-mirrored arrow), static variant, `render` for router links |
| `SideNav` | ✓ | Docs/app sidebar — `<nav>` landmark, `SideNavGroup` (titled, collapsible with `inert` closed state, animated like Accordion), `SideNavItem` (`aria-current="page"`, level 1/2, icon, `render` for router links), logical start/end layout |

### Data Display

| Component | Status | Notes |
|---|---|---|
| `ProgressBar` | ✓ | Determinate + indeterminate (animated sweep), error/success states, optional label + value |
| `ProgressCircle` | ✓ | Circular progress — determinate arc + indeterminate sweeping animation, 4 sizes, static variant, WCAG AA |
| `Tag` | ✓ | Semantic label — 6 statuses, filled/hollow fill styles, large/small sizes, optional icon |
| `Avatar` | ✓ | Circular avatar — photo / initials / icon fallback chain, 3 sizes, WCAG AA |
| `Code` | ✓ | Inline `<code>` chip — medium/small to match the surrounding text, always left-to-right |
| `CodeBlock` | ✓ | Multi-line code — optional title or tabs header, line numbers (hidden from screen readers), copy button with a status announcement, `error` variant, `diff` lines, `maxHeight`, focusable scroll region, `renderCode` for syntax highlighting (Shiki etc.), code stays LTR while the header and copy button follow the page direction, translatable labels |
| `StatusLight` | ✓ | Anchors a 16×16 colored dot to a corner of any element — 6 statuses (default, error, success, warning, informational, disabled), 4 logical positions (top/bottom × start/end), white ring separator, accessible `aria-label` |
| `Table` | ✓ | Native table primitives (`Table`, `TableHead`, `TableBody`, `TableRow`, `TableHeaderCell`, `TableCell`, `TableSelectCell`, `TableSelectAllCell`) — medium/small density, caption or `aria-label`, sortable headers with `aria-sort`, row selection with labelled checkboxes, text/code/media/status/actions cells, optional truncation, start/end alignment, scroll region that becomes focusable only when it overflows |
| `Badge` | Planned | Notification dot/count anchored to another element (text labels use `Tag`) |

### Surfaces

| Component | Status | Notes |
|---|---|---|
| `Notification` | ✓ | Inline status banner — informational / success / warning / error, stacked + inline layouts, optional title, description, actions, dismiss, WCAG AA (`role="alert"` for error/warning, `role="status"` for info/success) |
| `Drawer` | ✓ | Side panel via native `<dialog>` + `showModal()` — `start`/`end` side (follows text direction), medium 400px / small 320px, bottom sheet below MD with swipe-down to close, title + description, content slot, actions, dismissible, 250ms enter/exit (off with reduced motion), focus returns to the trigger |
| `Modal` | ✓ | Dialog overlay via native `<dialog>` + `showModal()` — medium/small widths, optional image header, description, children slot, primary + secondary actions, dismissible, responsive bottom-sheet on mobile, accessible via `aria-labelledby`/`aria-describedby` |
| `Accordion` | ✓ | Compound component (`Accordion`, `AccordionItem`, `AccordionTrigger`, `AccordionPanel`) — `small`/`medium` sizes, optional leading icon, `multiple` mode, controlled/uncontrolled, per-item disabled, animated panel via `grid-template-rows`, full ARIA |
| `Popover` | ✓ | Portal-rendered toggletip/hover popover — `top`/`bottom`/`start`/`end` placement with auto-flip/shift, SVG caret with seamless popup junction, `title` + `description` slots, custom `content` slot, optional close button, `openOnHover` mode, controlled/uncontrolled, Escape + outside-click dismiss, Floating UI auto-reposition, `role="dialog"` with `aria-labelledby`/`aria-describedby`, WCAG AA |
| `Toast` | ✓ | Provider/context notification system — `ToastProvider` + `useToast` hook, 6 viewport positions (`top`/`bottom` × `start`/`center`/`end`), auto-dismiss (default 5 s, `duration=0` persists), hover-pause timer, optional description/close button/actions (up to 2), enter/exit CSS transitions, `createPortal` to `document.body`, `aria-live="polite"` region, WCAG AA |

### Enhancers

| Component | Status | Notes |
|---|---|---|
| `Tooltip` | ✓ | Portal-rendered floating label — hover (600ms delay) + focus triggers, Escape to dismiss, Floating UI auto-flip/shift, SVG caret with seamless popup junction, WCAG 1.4.13 hoverable zone, `showTooltip={false}` on icon-only `Button`, WCAG AA |
| `Divider` | ✓ | Horizontal + vertical 1px separator — `role="separator"` with `aria-orientation`, static variant, WCAG AA |
| `ScrollArea` | ✓ | The system scrollbar — native one hidden, a 12px track with a 6px thumb per overflowing axis (click to jump, drag the thumb), optional edge fades, RTL, reduced motion; used by every scrolling component |
| `StatusLight` | ✓ | Anchors a 16×16 colored dot to a corner of any element — 6 statuses (default, error, success, warning, informational, disabled), 4 logical positions (top/bottom × start/end), white ring separator, accessible `aria-label` |
| `HintDot` | Planned | |

### Utility

| Export | Status | Notes |
|---|---|---|
| `DirectionProvider` | ✓ | React context provider — sets `dir` on `document.documentElement` and exposes direction to the tree via context |
| `useDirection` | ✓ | Hook returning `'ltr' \| 'rtl'`; returns `'ltr'` safely outside provider |

## Accessibility

All components target **WCAG 2.1 AA**. Patterns in use across the library:

- Field focus communicated via border-color change on `:focus-within` — no redundant focus ring on wrappers
- Character-limit fields: dual ARIA live regions, milestone announcements (50% / 25% / 10 chars / at-limit), 500ms debounce
- `SearchField` autocomplete: WAI-ARIA Combobox pattern — `role="combobox"`, DOM focus stays on input, `aria-activedescendant` for virtual navigation, polite live region announcing result counts (1400ms debounce)
- `Menu`: WAI-ARIA Menu pattern — `role="menu"`, arrow-key navigation, focus save/restore, transparent backdrop for outside-click capture
- `PhoneField`: `role="group"` wrapper, country button as WAI-ARIA combobox (`role="combobox"`, `aria-expanded`, `aria-haspopup="menu"`), printable-character typeahead in country list, `role="status"` live region for dial-code changes, `autocomplete="tel-national"` + `inputmode="numeric"` on phone input
- `SelectField`: trigger button as WAI-ARIA combobox (`role="combobox"`, `aria-expanded`, `aria-haspopup="menu"`), keyboard open/close (Space / Enter / ArrowDown / ArrowUp / Escape), `role="status"` live region announces selected option, focus restored to trigger on close
- `TimePicker`: trigger as button with `aria-haspopup="dialog"` + `aria-expanded`, popover is `role="dialog" aria-modal`, each column is `role="listbox"` with `aria-orientation="vertical"`, items are `role="option"` with `aria-selected`, roving tabindex within each column, Arrow up/down navigates within column, Escape closes, `role="status"` live region announces each committed time change
- `Checkbox`: native `<input type="checkbox">` (visually hidden) inside a `<label>` for form participation and screen-reader support; `indeterminate` set imperatively via ref; focus ring on indicator via `:has(:focus-visible)` with `mousedown` guard to suppress Chrome's checkbox `:focus-visible` on click; `CheckboxIndicator` is always `aria-hidden`
- `CheckboxGroup`: `role="group"` + `aria-labelledby` wired to label slot via `useId()`; group value state cascades to items via React context; parent checkbox derives indeterminate state from child values
- `RadioGroup`: `role="radiogroup"` + `aria-labelledby`; arrow-key navigation handled natively by browser when all radios share the same auto-generated `name` attribute
- `Toggle`: `<input type="checkbox" role="switch">` for switch semantics + form participation; `aria-checked` mirrors resolved checked state; same Chrome `:focus-visible` mousedown guard as Checkbox
- `RatingInput`: `role="radiogroup"` container with one `<input type="radio">` per star; each announces "N out of max stars"; browser handles arrow-key navigation natively; hover-preview fills stars up to cursor position; `data-mouse-focus` guard suppresses Chrome's `:focus-visible` on click
- `Slider`: each thumb is `div[role="slider"]` with `aria-valuemin/max/now/valuetext`; range mode constrains each thumb's `aria-valuemin/max` to the other thumb's value ± step; keyboard: Arrow ±step, Shift+Arrow ±largeStep, Home/End, PageUp/PageDown; horizontal arrows are RTL-aware (Left in RTL = increase); touch target 44×44 via `::after { inset: -14px }` on 16px thumb (WCAG 2.5.8); `aria-valuetext` driven by `getValueText` → `formatOptions` → raw number
- `Breadcrumbs`: `<nav aria-label>` landmark with `<ol>` list; ancestor crumbs are `<a>` (href) or `<button>` (onClick); last item has `aria-current="page"`; chevron separators are `aria-hidden`; overflow button has `aria-expanded` + `aria-haspopup="menu"`, reveals collapsed items via action Menu
- `Pagination`: `<nav aria-label>` landmark; page buttons have `aria-label="Page N"` + `aria-current="page"` on selected; prev/next carry descriptive `aria-label`; compact label is `aria-live="polite" aria-atomic="true"`; prev/next are `disabled` at boundaries (not just visually hidden)
- `Tabs`: WAI-ARIA Tabs pattern — `role="tablist"`, `role="tab"` with `aria-selected` + `aria-controls`, `role="tabpanel"` with `aria-labelledby`; roving tabindex (only selected tab is in the tab sequence); Arrow Left/Right navigates between tabs, Home/End jump to first/last, disabled tabs skipped; automatic activation model (activates on focus change)
- `Avatar`: `role="img"` on the root with `aria-label` defaulting to `name`; pass `aria-hidden` when decorative inside a labeled container; fallback layer is `aria-hidden` so only the outer label is announced
- `ProgressBar`: `role="progressbar"` + `aria-valuemin/max/now/text`; omits `aria-valuenow` when indeterminate; `aria-valuetext` reads "Loading…" for indeterminate
- `ProgressCircle`: `role="progressbar"` with same ARIA pattern as ProgressBar; SVG is `aria-hidden`; defaults `aria-label` to "Loading" in indeterminate state; `prefers-reduced-motion` replaces the sweeping animation with a slow opacity pulse on a fixed 50% arc
- `Divider`: `div[role="separator"]` with `aria-orientation="horizontal|vertical"`; decorative use — wrap in `aria-hidden` if purely visual
- `Tooltip`: `role="tooltip"` linked to trigger via `aria-describedby` (injected onto the child element via `cloneElement`); opens on hover (600ms delay) and focus (immediate); closes on `mouseleave`, `blur`, and `Escape`; `disabled` prop suppresses entirely; icon-only `Button` auto-wraps with tooltip using `label` as content — opt out with `showTooltip={false}`; hover-only tooltips are not accessible to touch/mobile users — use Popover for important content
- `Popover`: `role="dialog"` portal rendered via `createPortal`; trigger receives `aria-expanded`, `aria-controls`, `aria-haspopup="dialog"` via `cloneElement`; popup is `aria-labelledby` the title and `aria-describedby` the description (when present); focus moves to first focusable element (close button or popup itself) on open; Escape closes and returns focus to trigger; outside `mousedown` also closes; Floating UI `autoUpdate` keeps position correct during scroll/resize; `start`/`end` sides are direction-aware via `useDirection()`
- `Toast`: `createPortal` to `document.body`; region is `aria-live="polite" aria-relevant="additions" aria-atomic="false"` so screen readers announce new toasts without re-reading the stack; each card has `role="status"`; dismiss button has `aria-label="Dismiss"`; `duration=0` toasts are persistent and must be manually dismissed; hover pauses the auto-dismiss timer and resumes on mouse-leave; up to 2 action buttons dismiss the toast on click in addition to their own `onClick`
- Minimum 44px touch targets on interactive list items (WCAG 2.5.8)
- Icons are inline SVG with `aria-hidden="true"` — will be replaced by the icon library import when available

## Getting Started

```bash
cd design-system

# Install dependencies
npm install

# Start Storybook
npm run storybook

# Run tests
npm test

# Build design tokens from the Relay export
npm run build:tokens

# Build Storybook for deployment
npm run build-storybook
```

From the repo root, `npm run format` applies Prettier and `npm run lint` runs ESLint. CI fails on
any unformatted file or lint error.

## Project Structure

```
design-system/
└── src/
    ├── components/
    │   ├── Actions/
    │   │   ├── Button/
    │   │   ├── ButtonGroup/
    │   │   └── Stepper/
    │   ├── Fields/
    │   │   ├── TextField/
    │   │   ├── PasswordField/
    │   │   ├── TextArea/
    │   │   ├── SearchField/
    │   │   ├── PhoneField/
    │   │   ├── SelectField/
    │   │   ├── DatePicker/
    │   │   ├── TimePicker/
    │   │   └── FileUpload/
    │   ├── Inputs/
    │   │   ├── Checkbox/           ← Checkbox, CheckboxGroup
    │   │   ├── Radio/              ← Radio, RadioGroup
    │   │   ├── Toggle/             ← Toggle
    │   │   ├── RatingInput/        ← RatingInput
    │   │   └── InputIndicators/    ← CheckboxIndicator, RadioIndicator, ToggleIndicator (utility)
    │   ├── DataDisplay/
    │   │   ├── ProgressBar/
    │   │   ├── ProgressCircle/
    │   │   ├── Tag/
    │   │   ├── Avatar/
    │   │   ├── Code/
    │   │   ├── CodeBlock/
    │   │   └── Table/              ← Table, TableHead, TableBody, TableRow, TableHeaderCell, TableCell, selection cells
    │   ├── Navigation/
    │   │   ├── Menu/
    │   │   ├── Tabs/
    │   │   ├── Breadcrumbs/
    │   │   ├── Pagination/
    │   │   ├── Link/
    │   │   └── SideNav/            ← SideNav, SideNavGroup, SideNavItem
    │   ├── Surfaces/
    │   │   ├── Accordion/
    │   │   ├── Drawer/
    │   │   ├── Modal/
    │   │   ├── Notification/
    │   │   ├── Popover/
    │   │   └── Toast/
    │   └── Enhancers/
    │       ├── Tooltip/
    │       ├── Divider/
    │       └── ScrollArea/
    ├── mode/
    │   ├── ModeProvider.tsx       ← light/dark/system mode + DOM sync
    │   └── useMode.ts             ← hook for reading/setting the mode
    ├── utilities/
    │   ├── DirectionProvider.tsx  ← RTL/LTR context + DOM sync
    │   └── useDirection.ts        ← hook for reading direction in components
    └── tokens/
        ├── relay-export/   ← Figma variable export from Subliminal Relay (source of truth)
        └── generated/      ← CSS custom properties, typography classes, TS constants
```

Each component folder contains:
```
ComponentName.tsx          ← Component + exported types
ComponentName.css          ← BEM-structured styles using --sds-* tokens
ComponentName.stories.tsx  ← Storybook stories
ComponentName.test.tsx     ← Vitest + Testing Library tests
```

## License

See [LICENSE](LICENSE).
