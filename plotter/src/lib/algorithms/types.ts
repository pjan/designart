import type { Component } from 'svelte';

export interface SketchInstance {
  destroy(): void;
  exportSvg?(): void;
  exportPng?(): HTMLCanvasElement | null;
  ready?: Promise<void>;
  play?(): void;
  pause?(): void;
  reset?(): void;
  stepOnce?(): void;
  updateAnimationSettings?(settings: SketchAnimationSettings): void;
  getAnimationState?(): SketchAnimationState;
}

export type SketchRenderMode = 'static' | 'animated';

export interface SketchCreateContext {
  renderMode?: SketchRenderMode;
}

export interface SketchGenerateOptions {
  renderMode?: SketchRenderMode;
}

export interface SketchAnimationSettings {
  speed?: number;
  stepsPerFrame?: number;
  itemsPerFrame?: number;
  showTrails?: boolean;
  trailFade?: number;
  loop?: boolean;
  growRadius?: boolean;
  order?: string;
}

export interface SketchAnimationState {
  supported: boolean;
  playing: boolean;
  frame: number;
  label?: string;
  progress?: number;
  total?: number;
  fps?: number;
  stepMs?: number;
  renderMs?: number;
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

export interface ExploreSpec<
  P extends object = Record<string, unknown>,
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
  readonly aboutMarkdown?: string;
  createParamStore(): P;
  serializeParams(params: P): string;
  deserializeParams(raw: string): P;
  ExpertPanel: Component<ExpertPanelProps<P>>;
  ExplorePanel?: Component<ExplorePanelProps<Traits>>;
  createSketch(
    container: HTMLElement,
    params: Readonly<P>,
    context?: SketchCreateContext,
  ): SketchInstance;
  exploreSpec?: ExploreSpec<P, Traits>;
  getExportBasename?(params: Readonly<P>): string;
}
