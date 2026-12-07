# Relay export — the token source of truth

This folder is the input to `npm run build:tokens`: Figma's variables, exported with
**Subliminal Relay ≥ 0.7.0** ("Download All (.zip)"), unzipped as-is. Don't edit these files by
hand — change Figma and re-export.

| File | Role |
| --- | --- |
| `Globals.Value.tokens.json` | Primitives: colour ramps, font weights. Not emitted; Brand aliases into it. |
| `Brand.<mode>.tokens.json` | **The theme**: `Colors/Light/*` and `Colors/Dark/*`, `Opacity/*`, radius, size, border thickness, font family / weight / letter-spacing, and `Component/<Name>/…` (component colours per palette, and component sizes). One mode (currently `Subliminal`). |
| `Color mode.{Lightmode,Darkmode}.tokens.json` | Intent colours — each a Brand colour, alone or with an opacity (usually a Brand `Opacity/*` variable) — and `Component/<Name>/*` colours, each pointing at its Brand component colour. |
| `Breakpoint.{XL,LG,MD,SM,XS}.tokens.json` | Font sizes, line heights, viewport. Numbers only; typeface is a Brand decision. |
| `effect-styles.json` | Figma effect styles as CSS (`boxShadow`, …). Linked values become variable references. |
| `text-styles.json` | Figma text styles, each with the variable bound to every field. The `.sds-text--*` classes are built from these bindings. |

## To update

1. In Figma, run Relay → **Extract Tokens** → **Download All (.zip)**. There should be no red
   problems banner.
2. Replace every file here with the ZIP's contents.
3. `npm run build:tokens`. It fails, listing every problem, rather than guessing.

> **These files weren't produced by the plugin UI.** They are the output of Relay 0.7.0's
> extraction, run against the live Figma file through the Figma MCP (2026-12-06), and checked
> byte-for-byte against Figma. The next real "Download All (.zip)" should be identical.

## What the build relies on

- **Every intent colour derives from Brand** (193 of 195 per mode). Otherwise rebranding would miss
  it, and the build fails. The two exceptions, `Accents/Gradient/Primary-start` and `Primary-end`, are
  fixed by decision (`FIXED_TO_GLOBALS` in `build-color-layer.mjs`).
- **Brand colours are opaque.** Opacity belongs in Color mode; a translucent Brand colour would
  compound with every state's opacity.
- **A bound opacity is a Brand `Opacity/*` number** (0–100). An opacity bound to any other variable
  fails the build. A literal opacity is allowed too: the build emits it as a fixed percentage.
- **Each mode uses its own palette**: Lightmode uses `Colors/Light/*`, and Darkmode uses `Colors/Dark/*`.
- **Brand component colours live under `Component/<Name>/Colors/<Light|Dark>/…`**, each a colour from
  the same palette, alone or with an opacity (so they follow a rebrand, and can be translucent only
  through an explicit opacity). Every one needs its counterpart in the other palette. In CSS they're
  hooks a theme can set, `--sds-brand-component-<name>-<light|dark>-*`; unset, they fall back to
  Figma's formula. Color mode's `Component/*` tokens point at them, per mode.
- **Component sizes live under `Component/<Name>/Size/*`** and become
  `--sds-component-<name>-size-*` (e.g. `--sds-component-checkbox-size-indicator-large`).
- **Every type style has all five properties**: family, weight, letter-spacing (Brand), and size and
  line height (Breakpoint).
- **Type classes follow the Figma text styles** (when `text-styles.json` is present): each style's
  five bound variables are the class's five properties. A style with an unbound field, a Font size
  variable with no style, or a style bound to a variable that isn't exported fails the build.

## Format

This is Figma's own "Export variables" shape, so a hand export from Figma is interchangeable with
Relay's. Composed colours carry `$extensions["com.figma.composedColor"]`, with `colorArg` (which
variable) and `opacityArg`. `opacityArg` is either a number, `{ "type": "number", "value": 0–100 }`,
or a variable, `{ "type": "alias", "alias": { targetVariableId, targetVariableName,
targetVariableSetId, targetVariableSetName } }`. Relay ≤ 0.6.0 exported the variable form as
`value: 0`, so don't use an older export.

In the build, Brand `Opacity/<path>` becomes `--sds-opacity-<path>: N%`, and a composed colour bound
to it mixes through that variable, under its per-token override:

```css
color-mix(in srgb, var(--sds-brand-light-primary)
  var(--sds-mix-interactive-primary-filled-background-hover,
      var(--sds-opacity-interactive-filled-background-hover)), transparent)
```

See `CLAUDE.md` in the `subliminal-relay` repo.
