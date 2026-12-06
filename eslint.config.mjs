// ESLint flat config for the monorepo. Formatting is Prettier's job (eslint-config-prettier turns
// off every stylistic rule); ESLint only reports likely bugs, hook misuse and accessibility issues.
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import prettier from 'eslint-config-prettier';
import globals from 'globals';

export default tseslint.config(
  {
    ignores: [
      '.claude/**',
      '**/node_modules/**',
      '**/dist/**',
      '**/storybook-static/**',
      '**/coverage/**',
      'design-system/src/tokens/generated/**',
      'design-system/src/tokens/relay-export/**',
      // The Astro docs site isn't linted yet.
      'site/**',
    ],
  },

  js.configs.recommended,
  ...tseslint.configs.recommended,

  // Components, hooks, stories and tests: browser code.
  {
    files: ['design-system/src/**/*.{ts,tsx}', 'design-system/.storybook/**/*.{ts,tsx}'],
    languageOptions: {
      globals: globals.browser,
    },
    plugins: {
      'react-hooks': reactHooks,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      // React Compiler readiness rules (new in eslint-plugin-react-hooks 7). Warnings for now:
      // the components predate them, and fixing each one changes behaviour, so they're
      // migrated component by component rather than in the formatting change.
      'react-hooks/refs': 'warn',
      'react-hooks/set-state-in-effect': 'warn',
    },
  },
  {
    files: ['design-system/src/**/*.tsx'],
    ...jsxA11y.flatConfigs.recommended,
  },

  // Stories: a story's `render` function is rendered as a component, so hooks inside it are
  // fine even though the function isn't named like one.
  {
    files: ['design-system/src/**/*.stories.tsx'],
    rules: {
      'react-hooks/rules-of-hooks': 'off',
    },
  },

  // Build scripts and config files: Node.
  {
    files: ['**/*.{js,mjs,cjs}', 'design-system/*.ts'],
    languageOptions: {
      globals: globals.node,
    },
  },

  // Unused variables are allowed when prefixed with "_" (e.g. deprecated props kept for the API).
  {
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', ignoreRestSiblings: true },
      ],
    },
  },

  prettier,
);
