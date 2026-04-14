import type { Algorithm } from './types.ts';

// Algorithms self-register by importing this file and calling registerAlgorithm().
// Each algorithm's index.ts file handles its own registration.
// The +layout.svelte imports each algorithm's index.ts to trigger registration.

const _algorithms: Algorithm[] = [];

export const ALGORITHMS: ReadonlyArray<Algorithm> = _algorithms;

export function registerAlgorithm<P extends object, Traits extends object>(
  algo: Algorithm<P, Traits>,
): void {
  _algorithms.push(algo as unknown as Algorithm);
}

export function getAlgorithm(id: string): Algorithm | undefined {
  return _algorithms.find((a) => a.id === id);
}
