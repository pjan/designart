import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { svelteTesting } from '@testing-library/svelte/vite';
import path from 'path';

// https://vite.dev/config/
export default defineConfig({
  plugins: [svelte(), svelteTesting()],
  resolve: {
    alias: {
      $color: path.resolve('src/lib/color'),
      $palette: path.resolve('src/lib/palette'),
      $state: path.resolve('src/lib/state'),
      $utils: path.resolve('src/lib/utils'),
      $constants: path.resolve('src/lib/constants.ts'),
      $ui: path.resolve('src/lib/ui'),
    },
  },
  test: {
    environment: 'jsdom',
    include: ['test/**/*.test.{js,ts}'],
    setupFiles: ['test/setup.ts'],
    coverage: {
      provider: 'v8',
      // Measure coverage only on pure logic modules — components are UI and
      // mostly require a real browser to exercise meaningfully. The threshold
      // enforces quality on the algorithmic/business-logic core.
      include: [
        'src/lib/*.ts',
        'src/lib/color/*.ts',
        'src/lib/palette/*.ts',
        'src/lib/state/*.ts',
        'src/lib/ui/*.ts',
        'src/lib/utils/*.ts',
      ],
      exclude: [
        // Canvas drawing — requires a real browser, not testable in jsdom
        'src/lib/ui/chart-render.ts',
        // Pure constant declarations, no logic to test
        'src/lib/constants.ts',
        // Svelte reactive files — store and registry are integration points
        'src/lib/store.svelte.ts',
        'src/lib/picker-registry.svelte.ts',
      ],
      reporter: ['text', 'html'],
      thresholds: {
        lines: 80,
        functions: 75,
        branches: 65,
        statements: 80,
      },
    },
  },
});
