# Schemer

A color palette design tool that generates accessible color systems. Define hues, set lightness curves, and get a full palette with APCA-compliant contrast levels — all in the browser.

Built with Svelte 5 and Vite. No server required; state lives in the URL hash.

## Getting started

```sh
npm install
npm run dev
```

## Scripts

| Command                 | What it does                          |
| ----------------------- | ------------------------------------- |
| `npm run dev`           | Start the dev server with HMR         |
| `npm run build`         | Production build to `dist/`           |
| `npm run preview`       | Preview the production build locally  |
| `npm run check`         | Run `svelte-check` (types, CSS, a11y) |
| `npm run lint`          | ESLint                                |
| `npm run format`        | Prettier (write)                      |
| `npm run format:check`  | Prettier (check only)                 |
| `npm test`              | Run tests once (Vitest)               |
| `npm run test:watch`    | Run tests in watch mode               |
| `npm run test:coverage` | Run tests with coverage report        |

## Pre-commit

Husky runs `npm test` on every commit. Lint-staged auto-formats staged `.ts`, `.svelte`, `.json`, `.md`, `.css`, and `.html` files.

## Tech stack

- **Svelte 5** (runes) + **Vite**
- **APCA-W3** for perceptual contrast
- **d3-scale** for lightness curve interpolation
- **Vitest** + **@testing-library/svelte** for tests
