import { sveltekit } from '@sveltejs/kit/vite';
import { svelteTesting } from '@testing-library/svelte/vite';
import { defineConfig } from 'vite';
import { coverageConfigDefaults } from 'vitest/config';

export default defineConfig({
  plugins: [sveltekit(), svelteTesting()],
  // p5.js imports gifenc (CJS) as named exports — force pre-bundling to fix ESM interop
  optimizeDeps: {
    include: ['gifenc'],
  },
  test: {
    environment: 'jsdom',
    include: ['test/**/*.test.{js,ts}'],
    setupFiles: ['test/setup.ts'],
    // p5 imports gifenc (CJS) as named exports — inline forces Vite to handle CJS interop
    server: {
      deps: {
        inline: ['p5', 'gifenc'],
      },
    },
    coverage: {
      provider: 'v8',
      // Measure coverage only on pure logic modules — components and reactive
      // stores are integration points better exercised with e2e tests.
      include: [
        'src/lib/{color,fills,flowfield,geometry,layout,materials,math,packing,paths,random,rasterfx,ribbons,sampling,scalarfield,simulation}/**/*.ts',
        'src/lib/algorithms/**/*.ts',
        'src/lib/session-manager.ts',
      ],
      exclude: [
        ...coverageConfigDefaults.exclude,
        // p5 rendering — requires a real browser, not testable in jsdom
        '**/engine.ts',
        // Pure constant declarations, no logic to test
        '**/constants.ts',
        // Svelte reactive files — integration points
        '**/app-state.svelte.ts',
        '**/view-state.svelte.ts',
        // Algorithm registration files — side-effect imports only, no testable logic
        '**/algorithms/fidenza/index.ts',
        '**/algorithms/index.ts',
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
