import type { Component } from 'svelte';

export interface SketchInstance {
  destroy(): void;
  exportSvg?(): void;
}

export interface TraitSpec {
  values: readonly string[];
  weightZero?: readonly string[];
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface ExploreSpec<P extends Record<string, unknown> = any, Traits = any> {
  encodeSeed(traits: Traits, entropy: number): number;
  decodeSeed(seed: number): Traits & { entropy: number; version: number };
  traitsToParams(traits: Traits & { entropy: number }): Partial<P>;
  weights: Record<string, Record<string, number>>;
  traitMeta: Record<string, TraitSpec>;
  randomTraits(lockedTraits: Set<string>, currentTraits: Traits): Traits;
}

export interface Algorithm<P extends Record<string, unknown> = Record<string, unknown>> {
  readonly id: string;
  readonly name: string;
  readonly icon: Component;
  createParamStore(): P;
  serializeParams(params: P): string;
  deserializeParams(raw: string): P;
  Panel: Component<{ store: P; onRegenerate: () => void; canRegenerate?: boolean; onExportSvg?(): void; onSwitchToExplore?(): void }>;
  createSketch(container: HTMLElement, params: Readonly<P>): SketchInstance;
  exploreSpec?: ExploreSpec<P, Record<string, string>>;
}
