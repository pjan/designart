import type { Component } from 'svelte';

export interface SketchInstance {
  destroy(): void;
  exportSvg?(): void;
}

export interface TraitSpec {
  values: readonly string[];
  weightZero?: readonly string[];
}

export type ExploreTraitsState<Traits extends object = Record<string, string>> = Traits & {
  entropy: number;
  version: number;
};

export interface ExpertPanelProps<P extends object = object> {
  store: P;
  onRegenerate: () => void;
  canRegenerate?: boolean;
  onExportPng?(): void;
  onExportSvg?(): void;
  onSwitchToExplore?(): void;
}

export interface ExplorePanelProps<Traits extends object = Record<string, string>> {
  currentTraits: ExploreTraitsState<Traits>;
  lockedTraits: Set<string>;
  onTraitChange: (key: string, value: string) => void;
  onLockToggle: (key: string) => void;
  currentExploreSeed: number;
  onSeedChange: (seed: number) => void;
  onNewSeed: () => void;
  onExportPng?(): void;
  onExportSvg?(): void;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface ExploreSpec<
  P extends object = any,
  Traits extends object = Record<string, string>,
> {
  encodeSeed(traits: Traits, entropy: number): number;
  decodeSeed(seed: number): ExploreTraitsState<Traits>;
  traitsToParams(traits: Traits & { entropy: number }): Partial<P>;
  weights: Record<string, Record<string, number>>;
  traitMeta: Record<string, TraitSpec>;
  randomTraits(lockedTraits: Set<string>, currentTraits: Traits): Traits;
  normalizeTraits?(traits: ExploreTraitsState<Traits>): ExploreTraitsState<Traits>;
}

export interface Algorithm<
  P extends object = object,
  Traits extends object = Record<string, string>,
> {
  readonly id: string;
  readonly name: string;
  readonly icon: Component;
  createParamStore(): P;
  serializeParams(params: P): string;
  deserializeParams(raw: string): P;
  ExpertPanel: Component<ExpertPanelProps<P>>;
  ExplorePanel?: Component<ExplorePanelProps<Traits>>;
  createSketch(container: HTMLElement, params: Readonly<P>): SketchInstance;
  exploreSpec?: ExploreSpec<P, Traits>;
}
