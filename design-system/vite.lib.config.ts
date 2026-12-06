import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import dts from 'vite-plugin-dts';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf-8'));

// Never bundle anything a consumer's own node_modules should provide: react/react-dom
// (peerDependencies) and every real npm dependency (@floating-ui/dom, libphonenumber-js, …).
// Subpath imports count too — the automatic JSX runtime is `react/jsx-runtime`, and bundling it
// would pin the components to the React build we compiled against instead of the app's own.
const externalPackages = [
  ...Object.keys(pkg.dependencies ?? {}),
  ...Object.keys(pkg.peerDependencies ?? {}),
];
const isExternal = (id: string) =>
  externalPackages.some((name) => id === name || id.startsWith(`${name}/`));

export default defineConfig({
  plugins: [
    react(),
    dts({
      entryRoot: 'src',
      include: [
        'src/lib.ts',
        'src/components/**/*.{ts,tsx}',
        'src/mode/**/*.{ts,tsx}',
        'src/utilities/**/*.{ts,tsx}',
        'src/tokens/generated/tokens.ts',
      ],
      exclude: ['**/*.stories.tsx', '**/*.test.tsx'],
      // One self-contained dist/index.d.ts (needs @microsoft/api-extractor). v5 renamed this from
      // rollupTypes, which it now ignores without a warning.
      bundleTypes: true,
      insertTypesEntry: true,
    }),
  ],
  publicDir: false, // don't copy the CRA demo app's public/ (favicon, manifest.json, etc.)
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: true,
    cssCodeSplit: false,
    lib: {
      // fileURLToPath, not URL.pathname: on Windows .pathname is "/C:/…", which the bundler can't resolve.
      entry: fileURLToPath(new URL('./src/lib.ts', import.meta.url)),
      formats: ['es'],
      fileName: 'index',
    },
    rolldownOptions: {
      external: isExternal,
      output: {
        // Every component uses hooks or event handlers, so mark the bundle as client code for
        // React Server Components frameworks (Next.js App Router). Without it, importing any
        // component from a Server Component fails.
        banner: "'use client';",
      },
    },
  },
});
