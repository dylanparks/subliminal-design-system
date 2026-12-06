/// <reference types="vitest" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import { playwright } from '@vitest/browser-playwright';
import { flagpackAlias } from './vite.flagpack';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: flagpackAlias,
  },
  test: {
    globals: true,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
    },
    projects: [
      // Unit tests — jsdom
      {
        extends: true,
        test: {
          name: 'unit',
          include: ['src/**/*.test.{ts,tsx}'],
          environment: 'jsdom',
          setupFiles: ['./src/test/setup.ts'],
        },
      },
      // Storybook story tests — browser mode. Every story renders in Chromium as a smoke test,
      // with addon-a11y checks (see .storybook/preview.ts). The story files come from the
      // `stories` globs in .storybook/main.ts. Keep jsdom-only settings (environment, the
      // testing-library setup file, an exclude of *.stories.*) in the unit project: this one
      // extends the root config, and a root exclude of story files left it with zero tests.
      {
        extends: true,
        plugins: [
          storybookTest({ configDir: path.join(import.meta.dirname, '.storybook') }),
        ],
        test: {
          name: 'storybook',
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            instances: [{ browser: 'chromium' }],
          },
        },
      },
    ],
  },
});
