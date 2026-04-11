import type { Component } from 'svelte';

export interface SketchInstance {
  destroy(): void;
  exportSvg?(): void;
}

export interface Algorithm<P extends Record<string, unknown> = Record<string, unknown>> {
  readonly id: string;
  readonly name: string;
  readonly icon: Component;
  createParamStore(): P;
  serializeParams(params: P): string;
  deserializeParams(raw: string): P;
  Panel: Component<{ store: P; onRegenerate: () => void; canRegenerate?: boolean; onExportSvg?(): void }>;
  createSketch(container: HTMLElement, params: Readonly<P>): SketchInstance;
}
