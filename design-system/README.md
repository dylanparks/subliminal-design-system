# Subliminal Design System

Accessible, themeable React components backed by a Figma-driven design token pipeline.

## Install

```bash
npm install subliminal-design-system
```

Requires React 19 (`react` and `react-dom` are peer dependencies). The package is ESM-only.

## Use

Import the stylesheets once, at your app's entry point, then use the components:

```tsx
import 'subliminal-design-system/tokens.css';      // --sds-* CSS variables (Brand + light/dark)
import 'subliminal-design-system/typography.css';  // .sds-text--* type classes
import 'subliminal-design-system/style.css';       // component styles

import { Button, TextField } from 'subliminal-design-system';

export function SignIn() {
  return (
    <form>
      <TextField label="Email" type="email" />
      <Button label="Sign in" />
    </form>
  );
}
```

The components are marked `'use client'`, so they work from React Server Components frameworks
such as the Next.js App Router.

### Fonts

The tokens use Manrope and Work Sans (both SIL OFL). The package doesn't load them: self-host them,
or import `subliminal-design-system/fonts.css`, which loads them from Google Fonts (and so sends each
visitor's IP address to Google). Without either, text uses the fallback font.

### Light and dark mode

Set `data-sds-mode="light"` or `"dark"` on any element, or wrap your app in `ModeProvider`, which
follows the system setting and remembers the user's choice:

```tsx
import { ModeProvider, useMode } from 'subliminal-design-system';
```

### Themes

A theme is a set of `--sds-brand-*` values. Override them on `:root`, or on any element with
`data-sds-theme="<name>"` to theme just that section. To build tokens from your own Figma
export, run `npx sds-build-tokens --input ./tokens.zip --output ./src/design-tokens` and import the
generated `tokens.css` and `typography.css` instead of the package's.

Theming relies on CSS `light-dark()` and `color-mix()`: Chrome 123, Firefox 120, Safari 17.5 or later.

### Phone field flags

`PhoneField` ships no flag images. Pass `renderFlag` to draw them from any source; PhoneField
sizes, rounds and clips each one to its slot (32×24px or 20×15px). Return `null` to show no flag
for a country, or leave `renderFlag` out to show none. For example, with
[react-flagpack](https://github.com/Yummygum/flagpack) (which serves its images from `/flags`):

```tsx
import Flag from 'react-flagpack';
import 'react-flagpack/dist/style.css';

<PhoneField
  label="Phone number"
  renderFlag={({ flagpackCode, size }) => (
    <Flag code={flagpackCode} size={size === 'large' ? 'l' : 'm'} hasBorder={false} />
  )}
/>
```

`renderFlag` receives `{ country, flagpackCode, size, width, height }`; `country.code` is the ISO
3166-1 alpha-2 code, for libraries that use it.

## Docs

Component docs, Storybook and the token pipeline are in the
[GitHub repository](https://github.com/dylanparks/subliminal-design-system).

## License

MIT
