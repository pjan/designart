/**
 * Central application state using Svelte 5 runes.
 *
 * A single reactive class — the pure overrides.js functions can mutate
 * this object directly and $derived values recompute automatically.
 */

import { generatePalette } from '$palette/generator.js';
import { DEFAULT_HUES } from '$palette/presets.js';
import { hexToSrgb } from '$color/oklch.js';
import type {
  Hue,
  SpacingMode,
  ChromaMode,
  GrayMode,
  PaletteMode,
  ColorOverrides,
  GeneratedPalette,
} from './types.js';

class PaletteState {
  #nextId = 1;

  hues: Hue[] = $state(DEFAULT_HUES.map((h) => this.#newHue(h)));
  bgLight: string = $state('#ffffff');
  bgDark: string = $state('#111111');
  spacingMode: SpacingMode = $state('linear');
  chromaMode: ChromaMode = $state('even');
  chromaOverrides: number[] | null = $state(null);
  colorOverrides: ColorOverrides | null = $state(null);
  grayMode: GrayMode = $state('tinted');
  paletteMode: PaletteMode = $state('neutral');

  palette: GeneratedPalette = $derived.by(() => {
    const huesSnapshot = this.hues.map((h) => ({ ...h }));
    const chromaOvSnapshot = this.chromaOverrides ? [...this.chromaOverrides] : null;
    const colorOvSnapshot = this.colorOverrides
      ? Object.fromEntries(Object.entries(this.colorOverrides))
      : null;
    return generatePalette(
      huesSnapshot,
      hexToSrgb(this.bgLight),
      hexToSrgb(this.bgDark),
      this.spacingMode,
      chromaOvSnapshot,
      this.chromaMode,
      this.grayMode,
      this.paletteMode,
      colorOvSnapshot,
    );
  });

  nextHueId(): number {
    return this.#nextId++;
  }

  #newHue(hue: { name: string; H: number }): Hue {
    return { ...hue, id: this.#nextId++, keyColor: null, nameOverridden: false };
  }

  /** Add a hue with a stable id for keyed {#each}. */
  addHue(hue: { name: string; H: number }): void {
    this.hues.push(this.#newHue(hue));
  }
}

export const store = new PaletteState();
