import type { Algorithm } from './types.ts';

// Algorithms self-register by importing this file and calling registerAlgorithm().
// Each algorithm's index.ts file handles its own registration.
// The +layout.svelte imports each algorithm's index.ts to trigger registration.

const ABOUT_MARKDOWN_BY_PATH = import.meta.glob<string>('./*/about.md', {
  eager: true,
  import: 'default',
  query: '?raw',
});

const _algorithms: Algorithm[] = [];

export const ALGORITHMS: ReadonlyArray<Algorithm> = _algorithms;

function conventionAboutMarkdown(id: string): string | undefined {
  return ABOUT_MARKDOWN_BY_PATH[`./${id}/about.md`];
}

export function registerAlgorithm<P extends object, Traits extends object>(
  algo: Algorithm<P, Traits>,
): void {
  const mutable = algo as Algorithm<P, Traits> & { aboutMarkdown?: string };
  mutable.aboutMarkdown ??= conventionAboutMarkdown(algo.id);
  _algorithms.push(algo as unknown as Algorithm);
}

export function getAlgorithm(id: string): Algorithm | undefined {
  return _algorithms.find((a) => a.id === id);
}
