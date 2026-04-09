/**
 * Tests for chroma drag clamping in even vs max mode.
 */

import { describe, it, expect } from 'vitest';
import { maxChromaMulti, clearMultiCache } from '../src/lib/chart-logic.js';

describe('chroma drag clamping logic', () => {
  // Mirrors the chromaClamp function from ChartColumn.svelte
  function makeChromaClamp(
    lValues: number[],
    hueOverrides: number[],
    chromaMode: string,
    chromaValues: number[] | null,
    isHue: boolean,
    levelIndex: number,
  ) {
    return (val: number, i: number) => {
      const gamutMax = maxChromaMulti(lValues[i]!, hueOverrides[i]!);
      let ceil = gamutMax;
      if (chromaMode === 'even' && chromaValues) {
        const levelIdx = isHue ? i : levelIndex;
        ceil = Math.min(gamutMax, chromaValues[levelIdx] ?? gamutMax);
      }
      return Math.max(0, Math.min(ceil, val));
    };
  }

  it('in max mode, clamps to gamut max only', () => {
    clearMultiCache();
    const L = [0.5];
    const H = [250];
    const clamp = makeChromaClamp(L, H, 'max', null, true, 0);
    const gamutMax = maxChromaMulti(0.5, 250);
    // Value within gamut — unchanged
    expect(clamp(0.05, 0)).toBeCloseTo(0.05, 3);
    // Value above gamut — clamped to gamut max
    expect(clamp(0.5, 0)).toBeCloseTo(gamutMax, 3);
    // Negative — clamped to 0
    expect(clamp(-0.1, 0)).toBe(0);
  });

  it('in even mode, clamps to even chroma cap when lower than gamut max', () => {
    clearMultiCache();
    const L = [0.5];
    const H = [250];
    const evenCap = 0.05; // Lower than gamut max
    const clamp = makeChromaClamp(L, H, 'even', [evenCap], true, 0);
    // Value above even cap but within gamut — clamped to even cap
    const gamutMax = maxChromaMulti(0.5, 250);
    expect(gamutMax).toBeGreaterThan(evenCap); // Verify our assumption
    expect(clamp(0.1, 0)).toBeCloseTo(evenCap, 3);
  });

  it('in even mode, clamps to gamut max when lower than even cap', () => {
    clearMultiCache();
    const L = [0.95]; // Near white — very low gamut max
    const H = [250];
    const gamutMax = maxChromaMulti(0.95, 250);
    const evenCap = 0.2; // Higher than gamut max at this lightness
    expect(gamutMax).toBeLessThan(evenCap); // Verify our assumption
    const clamp = makeChromaClamp(L, H, 'even', [evenCap], true, 0);
    expect(clamp(0.3, 0)).toBeCloseTo(gamutMax, 3);
  });

  it('in even mode for level-detail, uses the selected level index for all points', () => {
    clearMultiCache();
    const L = [0.5, 0.6, 0.7];
    const H = [25, 250, 145];
    const chromaValues = [0.1, 0.05, 0.08, 0.03, 0.06]; // per-level caps
    const levelIndex = 3; // cap = 0.03
    const clamp = makeChromaClamp(L, H, 'even', chromaValues, false, levelIndex);

    // All 3 points should clamp to the same level cap (0.03)
    expect(clamp(0.1, 0)).toBeCloseTo(0.03, 3);
    expect(clamp(0.1, 1)).toBeCloseTo(0.03, 3);
    expect(clamp(0.1, 2)).toBeCloseTo(0.03, 3);
  });

  it('in even mode for hue-detail, uses each point index as level index', () => {
    clearMultiCache();
    const L = [0.5, 0.5, 0.5];
    const H = [250, 250, 250];
    const chromaValues = [0.1, 0.05, 0.08]; // different cap per level
    const clamp = makeChromaClamp(L, H, 'even', chromaValues, true, 0);

    expect(clamp(0.2, 0)).toBeCloseTo(0.1, 3);
    expect(clamp(0.2, 1)).toBeCloseTo(0.05, 3);
    expect(clamp(0.2, 2)).toBeCloseTo(0.08, 3);
  });
});
