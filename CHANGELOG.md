# Changelog

All notable changes to the Subliminal Design System are documented here.

---

## [Unreleased]

### Added

#### Component tokens: SideNav and Table
- New Figma `Component/*` tokens style larger components directly. SideNav reads
  `--sds-component-sidebar-*` (background, stroke, group title, and inactive and selected item
  colours with their hover states), and Table reads `--sds-component-table-*` (background,
  dividers, header background and text, sorted header, unsorted sort icon, selected row). The
  selected SideNav item now has its own hover state, as in Figma.
- Each follows the Brand palette, and a theme can restyle one component alone through its Brand
  hooks, `--sds-brand-component-<name>-<light|dark>-*` (also in `brandTokens.component`). They're
  unset by default; unset, each falls back to Figma's formula.
- The token build reads Brand `Component/<Name>/Colors/<Light|Dark>/…`: each must come from the same
  palette, alone or with an opacity, and have its counterpart in the other palette, or the build
  fails.
- Table's background is now `--sds-component-table-background`, transparent in Figma, so a table
  shows the surface it sits on (it was `--sds-neutral-background-default`).

#### ScrollArea: one scrollbar for the whole system
- New `ScrollArea` (Enhancers) is the system scrollbar: the native one is hidden and a 12px track
  with a 6px thumb (at least 24px long) appears per axis while there's more to scroll. Pointer
  cursor on the track (click to jump), grab / grabbing on the thumb (drag), thumb subtle →
  secondary on hover over 120ms. Options: vertical, horizontal or both; `maxHeight`; edge fades;
  a horizontal track inset; a `ul` viewport for lists. Right-to-left aware; track clicks scroll
  smoothly unless reduced motion is on. Pressing a track doesn't move focus.
- Every scrolling surface now uses it. Menu (with SelectField, PhoneField and Breadcrumbs),
  TimePicker and CodeBlock had their own copies of this scrollbar; Combobox and SearchField hid
  the native scrollbar with nothing in its place; Table, SideNav, Drawer and Modal showed the
  browser's own.
- Modal and Drawer content fades into the card (16px, `--sds-neutral-background-elevated`) at the
  top and bottom while there's more to scroll, as in the Modal design in Figma.

#### Documentation components: Link, Code, CodeBlock, SideNav, Table, Drawer
From the Figma section for the docs site (node 528:10924). All are exported from the package,
documented in `docs/components/`, and have unit tests, stories (including right-to-left) and
reduced-motion handling.
- **Link** — standalone or inline (always underlined), 4 sizes, `external` (new tab,
  `rel="noopener noreferrer"`, translatable announcement, arrow mirrored in RTL), static palette,
  `render` for router links.
- **Code** — inline code chip, medium/small, always left-to-right.
- **CodeBlock** — title or tabs header, optional line numbers, copy button with a live status
  announcement, keyboard-scrollable region, `renderCode` hook for syntax highlighting.
- **SideNav** — `SideNav`, `SideNavGroup` (collapsible, closed groups are `inert`), `SideNavItem`
  (`aria-current="page"`, two levels, icons, `render` for router links).
- **Table** — native table primitives with medium/small density, captions, sortable headers
  (`aria-sort`), row selection, text/code/media/status/actions cells, truncation, and a scroll
  region that is focusable only when it overflows. Replaces the planned entry.
- **Drawer** — native `<dialog>` side panel from the `start` or `end` edge, 400px/320px, bottom
  sheet with swipe-to-close below MD, 250ms enter/exit.
- **CodeBlock variants:** `variant="error"` for failed output, `diff` for unified diffs
  (tinted rows, `+`/`−` markers kept out of copies, translatable "Added"/"Removed" labels for
  screen readers) and `maxHeight` for long output. The header divider is gone (as in Figma),
  line numbers use the tertiary colour for AA contrast and stay pinned while scrolling
  sideways. Code scrolls into the block's padding and fades out at any edge with more beyond it
  (the block's background, 100% → 0%, as shadcn does). The native scrollbar is replaced by
  Menu's custom one on both axes, with its cursors (`pointer` track, `grab`/`grabbing` thumb).
- **Copy feedback:** CodeBlock's copy button confirms the result in its tooltip ("Copied" /
  "Copy failed") for 2 seconds, on touch screens too. Built on two new props: Tooltip `open`
  (hold it open regardless of hover and focus; Escape still dismisses) and Button
  `tooltipOpen` (passes it to an icon-only button's tooltip).
- New icons: `ArrowOutwardIcon`, `ArrowUpwardIcon`, `ArrowDownwardIcon`, `UnfoldMoreIcon`,
  `ContentCopyIcon`.

### Changed

#### Storybook 11
- `storybook` and every `@storybook/*` addon (a11y, docs, links, mcp, themes, vitest, react-vite) move
  to 11.0.2 together. Storybook's automigration check finds nothing to change; every story renders
  and passes its smoke and a11y test as before.

#### `sds-build-tokens` opens ZIPs itself; `adm-zip` removed
- The package no longer depends on `adm-zip`, so apps that install Subliminal no longer install it.
  `sds-build-tokens` reads Relay's "Download All (.zip)" with a small built-in reader
  (`unzip.mjs`, Node's zlib), and `--input ./tokens.zip` and the `subliminal-tokens*.zip`
  auto-detect work as before. Checked against a real Relay export: the 11 extracted files are
  byte-identical and the generated CSS and TypeScript don't change.
- It reads stored and deflated entries and fails with a clear message on anything else (ZIP64,
  encryption, other compression, a corrupt or truncated file). It writes every entry as a plain file
  (never a symlink), refuses paths that leave the extract folder, and won't inflate an entry past its
  declared size or 64 MB.

#### Dependencies: minor and patch updates
- React 19.3, Astro 7.4.14, libphonenumber-js 1.13.18, Playwright 1.65, Testing Library, vite-plugin-dts
  5.1.2 and others (replaces Dependabot's grouped PR). The library's `react`/`react-dom` peer range
  stays `^19.1.0`: only the dev and site versions move, so apps on React 19.1 and 19.2 still install
  cleanly.
- Astro 7.4.14 changes an inline script on every page, so the site's CSP hash in
  `site/public/_headers` is updated; without it browsers would block the script.
- `site/scripts/check-csp.mjs` found no pages on Windows (`URL.pathname` gives `/C:/…`); it now
  uses `fileURLToPath`, so `npm run build:site` works locally on Windows.

#### Component size tokens renamed
- Figma's `Size/Custom/*` moved to `Component/<Name>/Size/*`, so the CSS variables are renamed.
  Update any override: `--sds-size-custom-checkbox-{large,medium}` →
  `--sds-component-checkbox-size-indicator-{large,medium}`, `-radio-*` →
  `--sds-component-radio-size-indicator-*`, `-toggle-*` → `--sds-component-toggle-size-indicator-*`,
  `-slider-indicator` / `-slider-bar` → `--sds-component-slider-size-{indicator,bar}`,
  `-progress-bar` → `--sds-component-progress-bar-size-bar`, `-rating-star` →
  `--sds-component-ratings-input-size-star`. In TypeScript they moved from `sizeTokens.custom` to
  `componentTokens`.

#### Opacity tokens
- Brand's `Opacity/*` variables are now CSS custom properties, `--sds-opacity-*` (52, as
  percentages), and `opacityTokens` in `tokens.ts`. Intent colours bound to one (115 of 123 composed
  colours) mix through it, so changing an opacity in Figma changes every intent that uses it.
  `--sds-mix-<token>` still overrides a single token.
- The build fails if a composed colour's opacity is bound to anything but a Brand `Opacity/*`
  number. A literal opacity is still emitted as a fixed percentage.
- Re-exported from Figma with Relay 0.7.0. The Brand file is now `Brand.Subliminal.tokens.json`
  (the mode was renamed), Brand's Opacity set was restructured, and `Source Code Pro` joins the
  font list. Earlier Relay versions export a bound opacity as 0, so they must not be used.

#### Code typography
- New `.sds-text--code-medium` (14/20) and `.sds-text--code-small` (12/18) classes, set in
  Source Code Pro, from Figma's `Code/Medium` and `Code/Small` text styles. In Figma these styles
  now have their own variables: Breakpoint `Typography/Font size/Code/*` and
  `Typography/Line height/Code/*`, and Brand `Typography/Letter-spacing/Code/*` and
  `Typography/Font-weight/Code`, so they can be retuned apart from Content.

#### PhoneField flags come from a `renderFlag` prop
- **Breaking:** PhoneField no longer bundles react-flagpack's ~250 flag images, so it shows no
  flags by default. Pass `renderFlag` to draw them from any source (react-flagpack,
  country-flag-icons, your own images). PhoneField sizes, rounds and clips each flag to a 32×24px or
  20×15px slot; return `null` to show no flag for a country. `renderFlag` receives
  `{ country, flagpackCode, size, width, height }`. New exports: the `Country`,
  `PhoneFieldFlagProps` and `PhoneFieldFlagSize` types.
- `react-flagpack/dist/style.css` is no longer in `style.css`.

#### Menu's tag suffix is a Tag
- `suffix={{ type: 'tag' }}` on `MenuItem` now renders the `Tag` component (small, filled, neutral)
  instead of its own pill. The colours and padding are unchanged. The corners now use Tag's
  `--sds-radius-xsmall` instead of a full pill. PhoneField's dial-code suffix changes the same way.
- The `.sds-menu-item__suffix--tag` class is still on the element. Its pill styles are gone from
  `Menu.css`.

#### npm package
- Ready to publish: no longer `private`, with its own README and LICENSE, `homepage`, `bugs`,
  `engines`, `publishConfig` and a `prepublishOnly` build.
- `sideEffects` is now `["*.css"]`, so bundlers never drop a stylesheet import.
- `web-vitals` and `@material-symbols/svg-400` move to devDependencies: the components don't
  import them.

#### Build and test toolchain
- Vite 6 → 8 (Rolldown) with `@vitejs/plugin-react` 4 → 6, and Vitest 4 → 5.1 (`vitest`,
  `@vitest/browser`, `@vitest/browser-playwright`, `@vitest/coverage-v8`). Storybook 10.6 already
  supports both, so it stays.
- The library build uses `build.rolldownOptions` (Vite 8's name for `rollupOptions`). Its output is
  unchanged: the `'use client'` banner, external dependencies and their subpaths, and one bundled
  `dist/index.d.ts`.
- `vite.config.ts` imports `./vite.flagpack.ts` with its extension, as Vite's planned native config
  loader requires.
- CI type-checks all of `src` (components, stories and tests) with `tsc --noEmit`.

#### Chromatic fits the free plan's snapshot limit
- The Chromatic workflow only runs when a file Storybook renders from changes (`design-system/src`,
  `.storybook`, `public`, the Vite and TypeScript configs, `package.json` and the lockfile). CI,
  README and CHANGELOG changes no longer use snapshots.
- Draft pull requests aren't built; the first build runs when the PR is marked ready. A new push to a
  pull request cancels its build that hasn't started yet. Builds on `main` always finish.
- Dependabot branches are skipped (`skip: 'dependabot/**'`): Chromatic marks them as passed without
  taking snapshots. A lockfile change otherwise forces a full rebuild of every story in both modes.
- TurboSnap (`onlyChanged`) is now set in the workflow as well as `chromatic.config.json`.

### Fixed

#### ModeProvider: no hydration mismatch with server rendering
- `ModeProvider` read `localStorage` and `prefers-color-scheme` during its first render. A server
  has neither, so it rendered light while a browser in dark mode rendered dark, and React threw a
  hydration error (#418) and re-rendered the tree. Any server-rendered app (Next.js, Astro islands)
  hit it; on the docs site the mode toggle logged it on every load.
- The first render now matches the server: the stored mode is read in a layout effect and the OS
  preference comes from `useSyncExternalStore` with a server snapshot. Both settle before paint, so
  nothing flashes.
- In `system` mode, an OS light/dark change now also updates `resolvedMode` (and anything showing
  it, such as a toggle's label); before, only the page's `dark` class followed it.

#### Accessibility: every story now passes the a11y gate
The last five stories that skipped the CI axe check ('todo') now run it, and pass:
- **Tabs:** `Tab` accepts `aria-label`, so icon-only tabs can be named (the docs already said to
  pass it, but the prop was dropped). A tab now sets `aria-controls` only while its `TabPanel` is
  mounted, so a tab list without panels no longer points at missing IDs.
- **Slider:** the root is a `role="group"` named by the label, with `aria-disabled` when disabled.
  This groups the label, value inputs and thumbs for screen readers and marks the dimmed label as
  part of an inactive control (exempt from contrast under WCAG 1.4.3).
- **ProgressBar:** `aria-label` is documented as required when there is no `label`; the No Label
  story passes one.
- **SelectField:** already fixed; the stale opt-out was removed.
- **StatusLight:** story captions used `neutral-content-subtle` (2.66:1); they now use
  `neutral-content-tertiary`. The component itself was not affected.

#### Bundle size: libphonenumber-js tree-shakes again
- An app that doesn't use PhoneField no longer downloads libphonenumber-js and its metadata.
  PhoneField's country list was built when the module loaded (`getCountries().map(...)` and
  `new Intl.DisplayNames(...)` at the top level), which a bundler can't prove side-effect free, so
  it kept them in every app that imported anything from the package. The list is now built on
  first use by `getCountryList()` (internal; `COUNTRIES` was never exported from the package).
- The context objects (Menu, Tabs, Accordion, Toast, CheckboxGroup, RadioGroup, Mode, Direction)
  are marked `/* @__PURE__ */`, so unused ones are dropped too.
- One Button, in a production Vite build (React excluded, gzip): JS 32.2 kB → 8.5 kB, JS + CSS
  54.7 kB → 31.1 kB. Select alone: 37.3 → 13.7 kB JS; Modal alone: 34.8 → 11.0 kB JS.

#### Scrolling
- Modal: in a short window the content now shrinks and scrolls, so the actions stay in view.
- TimePicker: loads Menu's item styles itself; on a page with no Menu its options were unstyled.
- SideNav in a Drawer no longer scrolls by 4px (the last group's focus-ring room overflowed).
- Menu and TimePicker: clicking the scrollbar track no longer scrolls smoothly with reduced
  motion on.

#### Modal Docs page
- The Modal Docs page opened every story's modal at once, stacked on top of each other. Overlay
  demos (Modal, Drawer) now start open only on a story's own canvas; on a Docs page each opens
  from its button.

#### Accessibility QA (WCAG 2.2 AA)
- Storybook's axe checks now include the WCAG 2.1 A and 2.2 AA rules (target size, among
  others), not just 2.0 A/AA and 2.1 AA. Toast's stories are checked again (their known violation
  is fixed).
- DatePicker and TimePicker: clearing the field worked by mouse only. The clear button is now a
  tab stop while it shows, with the focus ring, and `Delete` / `Backspace` on the field clear it.
- DatePicker: Tab inside the open calendar closed it, so its previous and next buttons couldn't be
  reached by keyboard. Tab and Shift+Tab now cycle through the calendar's controls.
- Tooltip: Escape dismisses a tooltip from anywhere, so one opened by hover can be closed without
  moving the pointer (WCAG 1.4.13).
- ScrollArea: content that scrolls with nothing focusable inside (long text in a Drawer or Modal)
  makes itself a tab stop, so it can be scrolled by keyboard in Safari too (WCAG 2.1.1).
- CodeBlock with tabs: Tab stopped twice on the same code (the tab panel, then the code region).
  `TabPanel` takes `tabIndex={-1}` for content with its own tab stop, and CodeBlock uses it.
- Table: a cut-off (`truncate`) cell showed its full text only in a native `title`, out of reach
  by keyboard. While it's cut off it's now a tab stop that shows the full text in a Tooltip on
  hover and focus. Tooltip's new `describe={false}` keeps screen readers from reading it twice,
  and Tooltip keeps its child's own `ref` working.
  A long path in that tooltip wraps after its slashes ("design-system/src/components/" …)
  instead of inside a word. Tooltip text also wraps a word too long for it (a URL, an ID) rather
  than running out of the box.
- TimePicker: Tab past the last column closed the picker. Tab and Shift+Tab now cycle inside it,
  and `Home` / `End` pick a column's first / last item.
- DatePicker: `Home` / `End` (start / end of the week, or first / last month or year) and
  `PageUp` / `PageDown` (a month, with Shift a year; a year in the month grid; 12 in the year grid).

#### Toast stack: smooth expand and collapse
- Hovering or focusing a stack of toasts swapped the stacked cards for the expanded column in
  one frame. Every toast is now rendered all the time and placed by one transform, so the cards
  glide between stacked and expanded (position, scale, height, 300ms decelerating ease), the
  content of the cards behind fades in and out, and a dismissed card's neighbours slide into its
  place. Reduced motion turns the transitions off.
- Cards behind the front one are `inert` and hidden from screen readers until the stack expands,
  as before. Only the front toast counts down, and hovering or focusing the stack pauses it.
- Keyboard and screen readers: the toasts are a list in a "Notifications (Alt+T)" landmark, and
  Alt+T (`hotkey` on `ToastProvider`; `[]` turns it off) jumps to the newest. Each toast is a
  tab stop, so one with no buttons can be reached too; Tab moves on to the next toast. Escape
  dismisses the focused toast. A focused toast that leaves (Escape, its close button or an
  action) hands focus to the next toast, or back to where it was before, instead of dropping it
  on the page. The region is the only live region, so each toast is announced once (each card
  was a live region inside it, which some screen readers read twice).

#### Popups inside a Modal or Drawer
- Tooltip, Popover, Menu (and SelectField, PhoneField and Breadcrumbs), Combobox, DatePicker and
  TimePicker rendered behind the dialog's backdrop when opened from inside a Modal or Drawer: they
  portalled to `document.body`, and a modal `<dialog>` sits in the browser's top layer above it.
  They now portal into the `<dialog>` holding their anchor, and to `document.body` everywhere
  else. The new `usePortalContainer` hook and `portalContainer` helper do this.
- Toasts did the same while a Modal or Drawer was open. The toast region now moves into the open
  modal dialog on top (`useTopLayerContainer`), so toasts show above the backdrop and their
  buttons stay usable, and moves back to `document.body` when it closes.

#### Modal close button on the image, and Button focus
- The close button over a Modal's image is now the static filled xsmall `Button` (round, icon
  only, with its tooltip), as in Figma. Its hand-made copy took Neutral/Content/Primary for the
  icon on hover (a white icon on the white button in dark mode) and had no pressed state. It now
  sits at the inline end, so it moves to the left in right-to-left pages.
- `Button`: focus adds only the focus ring. Each variant's `:focus-visible` rule also reset the
  colours to default, so a focused button (such as a dialog's first button, focused on open)
  showed no hover or pressed state.

#### Informative text passes contrast
- Brand `Colors/Light/Informative` now aliases Globals `Sky/700` (`#005b6f`) instead of `Sky/600`
  (`#008caa`). Informative text was 3.62:1 on its background and 3.94:1 on white; it is now 7.09:1
  and 7.70:1, which passes WCAG AA. This changes `--sds-status-informative-content-default`, and the
  `content-subtle` and `stroke-default` colours mixed from it, in light mode. Dark mode is
  unchanged.
- Tag and Notification stories no longer opt out of the a11y test.

#### Modal closes cleanly when the browser closes it
- Chrome ignores `preventDefault()` on a second Escape press with no click or key press in
  between, so the native `<dialog>` could close without `onClose`. The page stayed scroll-locked,
  focus didn't return to the trigger, and the parent still thought the modal was open. Modal now
  handles the dialog's `close` event: it cleans up and calls `onClose`, or reopens a modal that
  isn't `dismissible`.
- New `closeLabel` prop (default `'Close modal'`) for the close button, so it can be translated.

#### Closed Accordion panels can't be focused
- A closed `AccordionPanel` stays in the DOM for its height animation, so links and buttons in it
  stayed in the tab order. Closed panels are now `inert`.

#### Type errors in stories and tests
- Under Vitest 5, jest-dom's matchers (`toBeInTheDocument` and the rest) had no types. The test
  setup now imports `@testing-library/jest-dom/vitest`.
- Accordion stories passed a `style` prop that Accordion doesn't take, so their width limit never
  applied. Each story now wraps the Accordion in a container with that width.
- FileUpload's rejection story takes its handler type from `FileUploadProps`.
- PasswordField's `CharacterLimit` story is removed: it passed `maxLength`, which PasswordField
  doesn't support.

#### Library build
- `npm run build:lib` failed on Windows: the entry path was built with `URL.pathname`, which is
  `/C:/…` there.
- React's JSX runtime (`react/jsx-runtime`) was bundled into `dist/index.js` instead of coming from
  the app's own React. Subpaths of every dependency are now external.
- The bundle starts with `'use client'`, so the components can be imported from React Server
  Components (Next.js App Router).
- Typings are one bundled `dist/index.d.ts`. vite-plugin-dts 5 renamed `rollupTypes` to
  `bundleTypes` and ignored the old name, so `dist` shipped one `.d.ts` per source file, re-exported
  through extensionless relative paths that `moduleResolution: "node16"`/`"nodenext"` can't
  resolve. API Extractor (which bundling needs) is now a devDependency.
- The package drops from 1,055 files (1.5 MB) to 14 (263 kB).

#### SelectField and PhoneField `aria-controls`
- SelectField's combobox trigger had no `aria-controls`, and PhoneField's pointed at an id the menu
  never had, so screen readers couldn't follow either trigger to its menu. Both now point at the
  menu's id.

#### Disabled cursor on FileUpload, ButtonGroup, Tabs, Accordion and Menu
- Disabled FileUpload zones, ButtonGroup items, Tabs, Accordion triggers and Menu items now show the
  `not-allowed` cursor, like every other component. Their CSS paired `cursor: not-allowed` with
  `pointer-events: none`, which hides the cursor.
- A disabled FileUpload now also disables its Upload button (it stayed focusable and was announced as
  enabled) and no longer shows the drag-over ring when a file is dragged over it.
- A disabled Menu item in a `configure` menu can no longer be dragged.

### Added

- **Menu `id` prop**, so the control that opens a menu can point at it with `aria-controls`.
  Generated when omitted, as before.
- **CI workflow** (`.github/workflows/ci.yml`) on every pull request and push to `main`: Prettier and
  ESLint, a typecheck of the Vite configs, the unit tests, the library build and a check of the
  package contents.
- **Prettier, ESLint and EditorConfig** at the repo root (`npm run format`, `npm run lint`). The whole
  repo was reformatted once; that commit is listed in `.git-blame-ignore-revs`.

### Deprecated

#### One name per prop across components
The old names still work and are marked `@deprecated`; they will be removed in a later release.

| Component | Old | New |
|---|---|---|
| ProgressCircle, Divider, Breadcrumbs, Tabs | `propStatic` | `isStatic` |
| CheckboxIndicator, RadioIndicator, ToggleIndicator | `onMedia` | `isStatic` |
| CheckboxIndicator | `selection` | `checked` + `indeterminate` |
| RadioIndicator | `selected` | `checked` |
| CheckboxGroup, RadioGroup | `onValueChange` | `onChange` |
| CheckboxGroup, RadioGroup | `errorMessage` | `message` |
| ProgressBar | `validationMessage` | `message` |
| FileUpload | `errorMessage`, `hint` | `message` (error color when `error`) |
| Tag | `type` | `status` |
| Tag | `fillStyle="solid" \| "outline"` | `fillStyle="filled" \| "hollow"` |
| StatusLight | `variant` | `status` |
| StatusLight | `'informative'` | `'informational'` |
| Modal, Notification | `dismissable` | `dismissible` |
| ButtonGroup | `mode="single" \| "multi"` | `selectionMode="single" \| "multiple"` |
| Pagination | `page`, `defaultPage` | `value`, `defaultValue` |
| Button | `disableTooltip` | `showTooltip` (default `true`) |
| Tooltip | `side="left" \| "right"` | `side="start" \| "end"` (follows the reading direction) |

- CSS class renames: `.sds-tag--solid` / `.sds-tag--outline` are now `.sds-tag--filled` / `.sds-tag--hollow`,
  and `.sds-status-light__dot--informative` is now `.sds-status-light__dot--informational`. Update any
  stylesheet that targets the old classes.

### Changed

#### FileUpload matches Figma's File Upload set
- New `size` prop: `large` (default, stacked and centred) and `medium` (one compact row, icon and title
  left, Upload button right). New `uploadList` slot renders items under the drop zone (10px below for
  Medium, 16px for Large; 16px between items).
- `FileUploadItem`: filename left and size right ("5.6 KB / 7.6 KB" while uploading), then the bar and the
  error message; the remove button is a 20px trash icon (new `DeleteIcon`) in a ghost xsmall button.
- Prompt title now reads "Drag & drop your file" as in Figma.

#### Site chrome and legal pages (logo, footer, Terms of Service, 404)
- The header shows the Subliminal Design System logo (the mark, "SUBLIMINAL", and "Design System" beneath;
  Figma › Page Blocks › Company Logo, 139×28, inline SVG so it follows light and dark mode) in a 60px bar,
  keeping the light/dark toggle. The site favicon is Figma's Favicon (mark at 28px in the 32px tile, so it reads larger in a tab), as `favicon.svg`, a 32px PNG, a
  16+32px `favicon.ico`, and a rounded-square `apple-touch-icon.png` (180px).
- The footer is now legal only: links to the Privacy Policy and Terms of Service, then a legal line in
  the smallest body style (Content/XSmall): © Subliminal Design System LLC, all rights reserved.
- New `/terms` (Terms of Service, from Figma's template; Virginia law) and a `404` page (Figma's template, with
  the design system's Button styles on a link). The Worker serves the 404 page with a 404 status
  (`not_found_handling = "404-page"` in `wrangler.toml`).

#### Privacy policy page
- The page follows Figma's Page Templates › Privacy Policy: a 1000px column inside the breakpoint's side
  padding (`--sds-viewport-x-padding`, now also used by the header and footer), a Titles/Huge title with an
  "Updated:" line, an Introduction, a numbered table of contents, and numbered sections with 48px between them.
- New `/privacy` page (Subliminal Design System LLC; written for visitors in the EU/UK, California and
  Virginia) and a footer link. Stylesheets are now always separate files (`inlineStylesheets: 'never'`), so
  editing a page's CSS no longer changes the CSP's style hash.
- The policy states that the site loads no third-party fonts or scripts, which is true once the
  self-hosted fonts below are deployed: publish them together. Update the policy before adding
  analytics, a newsletter, or accounts.

#### No requests to Google: self-hosted fonts and SVG file icons
- **Breaking:** `tokens.css` no longer `@import`s the brand fonts from Google. They moved to a new,
  optional `subliminal-design-system/fonts.css` (the `sds-build-tokens` CLI writes it too). Import it
  to keep the old behaviour, or self-host Manrope and Work Sans. Before, every visitor's browser
  contacted Google just because the design system was installed.
- The docs site self-hosts both fonts (Latin subset, `site/public/fonts/`, with their OFL licences), and
  its CSP no longer allows Google. A browser load of the built page makes no request to any other
  origin, and both fonts load from the site.
- `FileUploadItem` draws file-type icons as SVGs (the same Material Symbols Rounded glyphs) instead of
  the Material Symbols icon font, so it no longer imports a font from Google either.

#### Security hardening
- **Dependencies:** `npm audit` went from 28 findings (3 critical, 12 high) to 7 moderate ones, all in
  Storybook's development tooling. `adm-zip`, which `sds-build-tokens` uses to open a ZIP, is on the
  patched 0.6.1 (a crafted ZIP could allocate 4 GB or overwrite files through symlinks). Astro,
  Storybook, Vite and Vitest moved to patched minor versions. All stories render identically and the
  CLI output is byte-identical.
- **The site's Content-Security-Policy is now enforced at build time** (`site/scripts/check-csp.mjs`).
  It pins inline scripts and styles by hash, and the Astro upgrade changed Astro's own inline
  hydration scripts: with the old hashes the browser blocked them and the page's interactive parts
  stopped working. The hashes are updated, and the build now fails if they ever go stale.
- New headers: `Cross-Origin-Opener-Policy` and `Cross-Origin-Resource-Policy` (`same-origin`).
- Added `SECURITY.md`, weekly Dependabot updates, and least-privilege (`contents: read`)
  permissions on the Chromatic workflow.

#### FileUpload matches the other fields (Phase T.3)
- **Visual change:** the drop zone's border is the Field border (`--sds-border-thickness-field-large`, 2px) instead of
  1px, so the zone is 2px taller. It gets the Fields hover fill as well as the hover stroke, and
  keyboard focus shows the focus ring alone, as in Figma's File Upload. Dragging a file over keeps the
  ring plus the hover look.

#### Type classes are built from Figma's text styles (Phase T.3)
- Relay 0.6.0 exports Figma's text styles (`text-styles.json`) with the variable bound to each
  field. `build:tokens` builds each `.sds-text--*` class from those bindings. With the current
  export the generated `typography.css` is byte-identical to before; the difference is that
  re-hooking a style to another variable in Figma now changes the class with no other edit.
- The build fails if a text style has an unbound field, a Font size variable has no text style, or
  a style is bound to a variable the export doesn't contain. Without `text-styles.json` it infers the
  classes from the Font size names as before.
- The `text-styles.json` committed here was produced by running Relay's extraction against the live
  Figma file, not by the plugin UI; replace it with the next real export.

#### Five breakpoints: XL, LG, MD, SM, XS (Phase T.3)
- Figma's Breakpoint collection now has five modes. Each applies from its own width up to the next
  wider one, in `em` so it follows the reader's font size: **XL** ≥ 1536px (the default), **LG**
  1200–1535px, **MD** 768–1199px, **SM** 576–767px, **XS** below 576px. Adding or moving a
  breakpoint in Figma needs no code change.
- **Visual change:** the MD layout used to start below 1440px and now starts below 1200px, so
  between 1200px and 1439px wide the larger XL/LG type sizes apply (for example titles at 64px,
  not 56px). The new SM layout (below 768px) has the same type sizes as before for those widths; XS differs
  from SM only in its viewport variables.
- Modal's mobile layout now applies below the MD breakpoint (768px) and its test follows Figma's
  MD width.

#### Token names follow the kebab-case standard; Tag matches Figma's badge (Phase T.3)
- **Breaking, renamed CSS variables** (Figma renamed them; the build follows mechanically):

  | Before | After |
  |---|---|
  | `--sds-effects-focusring` | `--sds-effects-focus-ring` |
  | `--sds-effects-overlaysolid` | `--sds-effects-overlay-solid` |
  | `--sds-accents-solid-primaryweak` | `--sds-accents-solid-primary-weak` |
  | `--sds-accents-gradient-primarystart` | `--sds-accents-gradient-primary-start` |
  | `--sds-accents-gradient-primaryend` | `--sds-accents-gradient-primary-end` |
  | `--sds-effects-elevatedshadow-{blur,spread,x,y}` | `--sds-effects-elevated-shadow-{blur,spread,x,y}` |
  | `--sds-mix-effects-focusring` / `-overlaysolid` / `-accents-solid-primaryweak` | the same renames |

  The TypeScript token keys follow (`focusring` → `"focus-ring"`, `elevatedshadow` →
  `"elevated-shadow"`, and so on). The `Images/Dark-images` flag is renamed in Figma too, but it
  isn't emitted.
- **Visual change, Modal:** the mobile bottom-sheet layout applies below the MD breakpoint
  (768px, `48em`) instead of below 600px, so it follows Figma's breakpoints. A test fails if
  Modal's query ever differs from the breakpoint in `tokens.css`.
- New token `--sds-accents-solid-primary-stroke` (the brand accent at 30%, with an optional
  `--sds-mix-accents-solid-primary-stroke`).
- **Visual change, Tag:** the outline border is 1px (`--sds-border-thickness-data-badge`) instead of
  2px. Primary Tags use `--sds-accents-solid-primary-weak` for the fill and
  `--sds-accents-solid-primary` for the text; primary outline Tags also get that fill and
  `--sds-accents-solid-primary-stroke` for the border. Static outline Tags use
  `--sds-neutral-stroke-static-default` for the border. All as in Figma's Badges.

#### Radio indicator matches Figma's size (Phase T.3)
- **Visual change:** the Radio indicator is 24px (large) and 20px (medium) instead of 22px and
  18px, with an inner dot of 10px and 8px instead of 8px and 6px, as in Figma. It uses
  `--sds-size-custom-radio-large` / `--sds-size-custom-radio-medium`, so a theme can change it.

#### Component sizes and borders use tokens and rem (Phase T.3)
- **No visual change at default settings.** Every component story renders pixel-identical to
  before (201 of 211 stories compared; the rest are either not renderable offline or vary between
  runs on the old build too, and behave the same on the new one), and every changed CSS
  declaration resolves to the same value as before.
- Border widths use the Border-thickness tokens: field borders by size
  (`--sds-border-thickness-field-{large,medium,small}`), dropdown panels, Tooltip, Popover, Toast
  and Modal (`neutral-elevated`), Tabs (`neutral-divider`), Button, ButtonGroup, Stepper and
  Breadcrumbs (`interactive-*`), and the Checkbox, Radio and Toggle indicators
  (`interactive-secondary-inactive`). ButtonGroup's border-overlap margin follows its border.
  A theme can now change these, per field size.
- Control sizes use the Figma size tokens: `--sds-size-xsmall` (Stepper buttons, Pagination,
  Breadcrumbs overflow), `--sds-size-small` (small Combobox) and the `--sds-size-custom-*`
  tokens (Checkbox and Toggle indicators, Rating star, Slider thumb and track, ProgressBar track).
- Every other `px` length in component CSS is `rem` (÷ 16), so components scale with the reader's
  browser font size like the type does. Hairlines (1–2px widths and heights, borders, rings and
  outline offsets) and fully round radii stay `px`. Pagination's sliding indicator now measures the
  button's padding instead of assuming 8px. Modal's mobile layout switches below `37.5em` (600px
  at the default size) instead of `max-width: 599px`, so it follows the font size too.

#### Focus rings, button labels and effect styles follow Figma (Phase T.3)
- New token `--sds-border-thickness-focus-ring` (Brand › Border-thickness › Focus-ring, 4px).
  Every component's focus ring uses it: plain rings via the Focus effect style
  (`--sds-effect-interactive-element-focus-box-shadow`), outlines and inset rings via the width
  token directly. **Visual change:** ButtonGroup, Stepper, Popover, Toast, PasswordField and the
  Menu toggle zone go from 3px to 4px; DatePicker and PhoneField from 2px to 4px. The unused
  `.sds-checkbox-indicator--focus-ring` hook goes from 6px to 4px.
- Effect-style variables (`--sds-effect-*`) now reference the variables their values are linked to
  in Figma instead of fixed values, and are re-declared on `[data-sds-theme]` and
  `[data-sds-mode]` sections, so they follow the theme and mode. **Visual change:** in dark mode,
  Tooltip, Popover, Modal and Toast no longer show a drop shadow; Figma's Darkmode sets the
  elevated-shadow sizes to 0, which Menu, DatePicker, Combobox, SearchField and TimePicker
  already followed.
- **Visual change:** Medium Button and ButtonGroup labels use `interactive-medium` (16/24px)
  instead of `interactive-large` (20/32px), as in Figma.
- **Visual change:** Large Button labels use `interactive-large` (20/32px) instead of
  `interactive-huge` (24/36px); Figma's Large buttons all use Interactive/Large.
- **Visual change:** selected options in Menu (so Select, Combobox, Phone Field and Time Picker
  lists too) and the selected day or month in Date Picker now use the whole Interactive style,
  including its Manrope family. Before, only the weight and letter-spacing changed, so the text
  stayed in Work Sans.
- **Visual change:** the ProgressBar validation message uses `content-xsmall` (12px) instead of
  `content-small` (14px).
- **Breaking:** ButtonGroup no longer has a `large` size (`ButtonGroupSize` is now
  `'xsmall' | 'small' | 'medium'`); Figma's Button Group only has those three.

#### Colour tokens derive from Brand at runtime (Phase T.2.1)
- `tokens.css` now has a **Brand layer**: `--sds-brand-light-*` and `--sds-brand-dark-*`, both
  palettes, mirroring the Figma Brand collection. Intent colours are no longer baked hex values;
  they're formulas over Brand, e.g.
  `color-mix(in srgb, var(--sds-brand-light-primary) var(--sds-mix-interactive-primary-filled-background-hover, 93%), transparent)`.
  **Rebrand by overriding `--sds-brand-*`. No rebuild needed.**
- Every composed state has an optional `--sds-mix-<token>` variable. Set one (e.g. `80%`) to
  retune that state's opacity in both modes.
- **Themes and modes, scoped to any section (Phase T.2.4).** Two independent hooks:
  - **Theme** = a whole Brand, user-named. Put `data-sds-theme="<name>"` on any element and set
    `--sds-brand-*` (and optionally `--sds-mix-*`) on it; everything inside re-themes.
  - **Mode** = a fixed system axis (light/dark). Put `data-sds-mode="light|dark"` on any element.
    `.dark` still works; it is what ModeProvider sets on `<html>`.

  They nest freely: a theme on a dark page, dark inside a theme, a light section inside a dark page
  inside a theme. Intent tokens use CSS `light-dark()`, which resolves on the element using the
  colour, from its inherited `color-scheme`. **This requires browsers from mid-2024 onward**
  (Chrome 123, Firefox 120, Safari 17.5); `color-mix()` alone needed 2023 browsers.
- Modes now set `color-scheme`, so **native scrollbars and form controls follow the mode** (dark
  in dark mode). Previously nothing set it.
- `build-tokens.mjs` reads colours from a Brand-layer Relay export (≥ 0.5.0) and fails the build,
  rather than guessing, if an intent colour doesn't derive from Brand, a Brand colour is
  translucent, or a mode uses the other palette. Style Dictionary is no longer used for colours.
- New `brandTokens` export in `tokens.ts` (typed `var(--sds-brand-…)` references).
- **Visual change:** colours now follow the redesigned Figma file. 112 of the 169 pre-existing
  light-mode intent tokens render differently, including the focus ring (`#8f9fbf` → `#7a8fff`).

### Removed / renamed (breaking)

#### Theme vs Mode: names now follow the terminology
A **theme** is a whole Brand (colours, typography, radii, borders) with a user-chosen name. A
**mode** is a fixed system axis that every theme supports (light/dark). The provider that switches
light/dark was named for themes, so it's been renamed to say what it does:

| Before | After |
| --- | --- |
| `ThemeProvider` (prop `defaultTheme`) | `ModeProvider` (prop `defaultMode`) |
| `useTheme()` → `{ theme, resolvedTheme, setTheme, toggleTheme }` | `useMode()` → `{ mode, resolvedMode, setMode, toggleMode }` |
| types `Theme`, `ResolvedTheme`, `ThemeContextValue`; `ThemeContext` | `Mode`, `ResolvedMode`, `ModeContextValue`; `ModeContext` |
| `src/theme/` | `src/mode/` |
| localStorage key `sds-theme` | `sds-mode`. The old key is still read once and migrated, so a stored preference survives the rename. |

Behaviour is unchanged: it still toggles `.dark` on `<html>`. On the site, `ThemeToggle` /
`theme-init.js` are now `ModeToggle` / `mode-init.js`.

#### Radius, size, border and typography come from the Brand-layer export (Phase T.2.2)
Names are now a mechanical translation of the Figma path, without the collection name (the
shortest form, since developers type these).

| Before | After | Figma source |
| --- | --- | --- |
| `--sds-shape-border-radius-{xxsmall…xlarge,round}` | `--sds-radius-{…}` | `Brand/Radius/*` |
| `--sds-shape-border-radius-display-{small,medium,large}` | `--sds-radius-cards-{small,medium,large}` | `Brand/Radius/Cards/*` |
| `--sds-spacing-size-{xsmall…large}` | `--sds-size-{xsmall…large}` | `Brand/Size/*` |
| `--sds-typography-*-body-content-*` | `--sds-typography-*-content-*` | `Brand` / `Breakpoint` › Typography |
| `--sds-typography-*-body-interactive-*` | `--sds-typography-*-interactive-*` | |
| `.sds-text--body-content-*` | `.sds-text--content-*` | |
| `.sds-text--body-interactive-*` | `.sds-text--interactive-*` | |
| `--sds-effect-interactive-element-elevated-box-shadow` | `--sds-effect-static-element-elevated-box-shadow` | effect style moved in Figma |

`title` / `subtitle` names and `--sds-viewport-width` / `-x-padding` are unchanged.

- **New:** `--sds-border-thickness-*` (14), `--sds-size-custom-*` (slider, checkbox, toggle, radio,
  progress bar, rating star), `--sds-viewport-min-height`.
- **Themeable:** every Brand value above can be overridden on a `[data-sds-theme]` element.
- **Font families include a fallback**, e.g. `"Work Sans", ui-sans-serif, system-ui, sans-serif`.
- `tokens.ts`: `shapeTokens` / `spacingTokens` / `breakpointTokens` are replaced by `radiusTokens`,
  `sizeTokens`, `borderThicknessTokens`, `viewportTokens`; `typographyTokens` follows the new names.
- **Visual change:** letter-spacing tightens throughout (e.g. `interactive-medium` +0.2px → −0.5px,
  `content-huge` −0.5px → −1.5px) and subtitles go from weight 600 to 700. Font sizes and line
  heights are unchanged. `interactive` text no longer switches to Work Sans below 1440px: the
  typeface is a Brand decision, not a breakpoint one.
- The build **fails** if a type style is missing any of its five properties. The old generator
  silently left it out, which is how a line height could disappear unnoticed.
- Each narrower breakpoint now overrides relative to the next-wider one, not to the default. No
  current value was affected, but a value that returned to the default at the narrowest width
  would previously have shown the middle breakpoint's value on phones.
- Float noise is rounded in effect-style values too (`0.10000000149011612` → `0.1`).
- `build-tokens.mjs` reads **only** the Brand-layer export now; the legacy files in
  `src/tokens/default-values/` are no longer used.

#### Sizes follow the reader's font-size setting: rem and em (Phase T.2.5)
Figma stays in px; the build converts with a fixed rule (px ÷ 16), so names still map mechanically.

- **rem:** font size, line height, letter-spacing, `--sds-size-*`, `--sds-radius-*`. Someone who sets
  their browser to 20px text now gets 20px labels in 45px-tall controls, not 16px in 36px.
- **px, deliberately:** border thickness (hairlines shouldn't scale to blurry fractions),
  `--sds-radius-round` (999px only means "fully round"), and `--sds-viewport-*` (Figma frame sizes).
- **Breakpoints are em, in range syntax** (`@media (width < 90em)`), which is exact where
  `max-width: 1439px` was off by one. At a larger text setting the layout moves to the narrower
  breakpoint sooner, so bigger text gets the room it needs.
- **No visual change at default settings.** Every scale value computes to exactly the same px as
  before, verified at all three breakpoint widths.

#### Cutover: the Brand-layer export is the only token input (Phase T.2.3)
- **`npx sds-build-tokens` now ships.** `package.json` `files` listed only `dist`, so the CLI's
  entry point was missing from the published package. It now includes `build-tokens.mjs` and its
  three modules. Verified by installing the packed tarball into an empty project and building from
  a real Relay ZIP; the output is byte-identical to the repo's.
- **`--output` is required when run from an installed package.** The default pointed inside the
  package, so tokens would have been written into `node_modules` and wiped on the next install.
  Without `--input` or a `subliminal-tokens*.zip` in the current directory, the CLI now explains how
  to export instead of looking for files that don't ship.
- Removed `src/tokens/default-values/` (the legacy 12-collection export, unused since T.2.2) and the
  `style-dictionary` dependency (unused since T.2.1). That's 92 fewer packages for consumers to install.
- README "Token Pipeline" section rewritten for the four collections, runtime derivation, themes
  vs modes, and the consumer CLI.

#### Token variables

- `--sds-effects-focus` → `--sds-effects-focusring`
- `--sds-effects-shadowdefault` → `--sds-effects-dropshadow-elevated` (the 10% elevation shadow;
  `--sds-effects-dropshadow-default` is the 0% interactive-state shadow and is *not* a replacement)
- `--sds-effects-values-elevated-{blur,spread,x,y}` → `--sds-effects-elevatedshadow-{blur,spread,x,y}`
- `--sds-effects-shadowcallout` → `--sds-effects-dropshadow-callout` (now 30% Brand Shadow, was opaque)
- `--sds-utility-transparent` removed (use `transparent`)
- New: `--sds-effects-dropshadow-{default,hover,active,disabled}`

### Added

#### Library build (npm publish readiness)
- `npm run build:lib` (Vite lib mode, `vite.lib.config.ts`) produces a real publishable package
  in `design-system/dist/`: a single ESM bundle (`index.js`), rolled TypeScript declarations,
  and three separate CSS files (`style.css` for component rules, `tokens.css`, `typography.css`).
  `react`/`react-dom` and every other real dependency are externalized, not bundled.
- New `package.json` `exports` map: `subliminal-design-system` (components + mode + utilities +
  typed tokens), `subliminal-design-system/style.css`, `/tokens.css`, `/typography.css`.
  `react`/`react-dom` moved from `dependencies` to `peerDependencies` (correct for a library —
  prevents consumers from getting a duplicate React instance).
- Package metadata: `license` (MIT), `repository`, `keywords`, `description`, `sideEffects: false`
  (enables consumer-side tree-shaking), `files: ["dist"]`.
- New `design-system/src/lib.ts` — the library's public entry point, distinct from the existing
  CRA demo app entry (`src/index.tsx`), which is not included in the published package.
- Root-level `npm run build:site` script — builds `design-system`'s library **before** `site`'s
  build, now required since `site` consumes the real package exports instead of deep source
  paths. **Deploy-affecting:** the Cloudflare Worker's dashboard Build command must change from
  `npm run build -w site` to `npm run build:site`.

#### New components
- **Accordion** (`Surfaces/Accordion`) — collapsible disclosure component built with compound components (`Accordion`, `AccordionItem`, `AccordionTrigger`, `AccordionPanel`). Supports `small` and `large` sizes, optional leading icon per trigger, `multiple` prop for allowing multiple panels open simultaneously, controlled and uncontrolled modes, and per-item `disabled` state. Panel animates open/close via `grid-template-rows` (no JS height measurement). Full ARIA support: `aria-expanded`, `aria-controls`, `role="region"`, keyboard navigation (Arrow Up/Down, Home, End). Hover/active background fills the whole card via CSS `:has()`.
- **Modal** (`Surfaces/Modal`) — dialog overlay using the native `<dialog>` element with `showModal()` for built-in focus trapping, ESC key handling, and top-layer rendering. Supports `medium` (600px) and `small` (380px) widths, optional image-header variant, optional description and children slot, up to 2 action buttons (primary filled + secondary hollow), and a dismissible close button. Responsive: bottom-sheet layout with stacked full-width actions on narrow viewports. Linked `aria-labelledby` / `aria-describedby` via `useId()` for accessible multi-instance support.
- **Notification** (`Surfaces/Notification`) — status-colored alert/status banner with `informational`, `success`, `warning`, and `error` variants. Supports `stacked` and `inline` layouts, optional description, up to 2 action buttons, and a dismissible close button. Uses `role="alert"` + `aria-live="assertive"` for error/warning and `role="status"` + `aria-live="polite"` for info/success (WCAG AA SC 4.1.3).
- **ProgressCircle** (`DataDisplay/ProgressCircle`) — circular progress indicator with determinate and indeterminate modes.
- **Pagination** (`Navigation/Pagination`) — page navigation control with first/prev/next/last and direct page input.
- **Divider** (`Enhancers/Divider`) — horizontal or vertical separator.
- **Tooltip** (`Enhancers/Tooltip`) — floating label anchored to a trigger element via Floating UI.

#### Typography utility class system
- `build-tokens.mjs` now auto-generates `src/tokens/generated/typography.css` from the existing token JSON.
- 18 utility classes produced: `.sds-text--{category}-{size}` (title × 5, subtitle × 4, body-content × 5, body-interactive × 4).
- Each class declares all 5 font properties (`font-family`, `font-size`, `font-weight`, `line-height`, `letter-spacing`) via CSS custom properties.
- Responsive token overrides in `tokens.css` automatically apply to every utility class at each breakpoint — no duplication needed.
- `preview.ts` imports `typography.css` so all Storybook stories render with correct typography.

### Changed

#### Typography refactor — all components
All 30+ components migrated from per-rule `--sds-typography-*` token declarations to the new utility classes. Impact:

- **~317 lines of CSS removed** across component stylesheets. Repeated 5-property blocks replaced by a single class name on the element.
- Floating-label state overrides (3-prop: `font-size`, `line-height`, `letter-spacing`) are preserved in component CSS where needed.
- Layout tokens that happen to use typography token values (e.g. `height: var(--sds-typography-line-height-*)` on indicator elements) are unchanged.

#### Portal-rendered menu typography
- `.sds-menu-item` now owns its `body-content-medium` typography directly in `Menu.css`. All consumers (Menu, Combobox, TimePicker, SearchField) inherit it without per-instance class declarations.
- `.sds-datepicker__day-btn` and `.sds-datepicker__grid-btn` declare typography tokens directly after `all: unset` — utility classes cannot survive an `all: unset` reset at equal cascade specificity.

### Fixed
- Combobox listbox options, TimePicker column items, and DatePicker calendar buttons were not applying the correct font family in portal-rendered contexts (appended to `document.body` outside any themed ancestor).
- DatePicker year-mode grid buttons were missing the `body-content-small` typography scale.
- `ThemeProvider` crashed on the server (`window is not defined`) whenever it resolved to the `'system'` theme during SSR — `getSystemTheme()` called `window.matchMedia` unconditionally instead of guarding for a non-browser environment the way `readStoredTheme()` already did. Found while integrating the Astro site (Phase 3), where `ThemeProvider` renders inside a server-rendered `client:load` island.
- `Tooltip` and `Toast` failed to type-check (`useRef<T>()` called with no initial value) under current `@types/react` — both now explicitly initialize with `undefined`. `PhoneField`'s country-selector `<button>` set an `autoComplete="country"` attribute that isn't valid on `<button>` elements and had no actual effect in any browser (autocomplete only applies to form input elements) — removed. Found while generating TypeScript declarations for the npm package build (Phase 2.0); these type errors would have failed the existing `npm run build` script too.
