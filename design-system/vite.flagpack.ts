// Used by vite.config.ts (dev server, Vitest, Storybook) only — the npm build ships no flags.
//
// The Storybook flag adapter (src/storybook/FlagpackFlag.tsx) imports react-flagpack's flag SVGs
// as modules through this alias, so stories don't need them served from a /flags URL.
//
// The directory is resolved through Node rather than assumed to be ./node_modules: npm
// workspaces hoist react-flagpack to the monorepo root.
import { createRequire } from 'node:module';
import path from 'node:path';

export const FLAGPACK_FLAGS_ALIAS = '@sds-flagpack-flags';

export const flagpackFlagsDir = path.join(
  path.dirname(createRequire(import.meta.url).resolve('react-flagpack/package.json')),
  'dist/flags',
);

export const flagpackAlias = { [FLAGPACK_FLAGS_ALIAS]: flagpackFlagsDir };
