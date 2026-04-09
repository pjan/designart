/**
 * Tests for palette generation edge cases relevant to the Svelte app.
 * Covers empty hues, computeChromaCaps refinement, and single-hue scenarios.
 */

import { describe, it, expect } from 'vitest';
import {
  generatePalette,
  computeAPCAStops,
  computeChromaCaps,
  findLForTargetAPCAY,
} from '$palette/generator.js';
import { hexToSrgb } from '$color/oklch.js';
import { maxChroma } from '$color/gamut.js';

const white = hexToSrgb('#ffffff');
const dark = hexToSrgb('#111111');

describe('generatePalette with empty hues', () => {
  it('generates a palette with only the gray row', () => {
    const p = generatePalette([], white, dark, 'linear', null, 'even', 'tinted', 'neutral', null);
    expect(p.rows.length).toBe(1);
    expect(p.rows[0]!.isGray).toBe(true);
  });

  it('gray row has 9 colors', () => {
    const p = generatePalette([], white, dark, 'linear', null, 'even', 'tinted', 'neutral', null);
    expect(p.rows[0]!.colors.length).toBe(9);
  });

  it('has 9 stops', () => {
    const p = generatePalette([], white, dark, 'linear', null, 'even', 'tinted', 'neutral', null);
    expect(p.stops.length).toBe(9);
  });

  it('chromaCaps are all zero with no hues', () => {
    const p = generatePalette([], white, dark, 'linear', null, 'even', 'tinted', 'neutral', null);
    for (const cap of p.chromaCaps) {
      expect(cap).toBe(0);
    }
  });

  it('chromaValues are all zero with no hues', () => {
    const p = generatePalette([], white, dark, 'linear', null, 'even', 'tinted', 'neutral', null);
    for (const val of p.chromaValues) {
      expect(val).toBe(0);
    }
  });
});

describe('generatePalette with single hue', () => {
  it('produces gray + 1 chromatic row', () => {
    const p = generatePalette([{ name: 'Blue', H: 250 }], white, dark, 'linear', null, 'even');
    expect(p.rows.length).toBe(2);
    expect(p.rows[0]!.isGray).toBe(true);
    expect(p.rows[1]!.hue).toBe(250);
  });

  it('chromatic row colors are all within gamut', () => {
    const p = generatePalette([{ name: 'Red', H: 0 }], white, dark, 'linear', null, 'even');
    for (const color of p.rows[1]!.colors) {
      const gamutMax = maxChroma(color.L, color.H);
      expect(color.C).toBeLessThanOrEqual(gamutMax + 0.005);
    }
  });

  it('chromaCaps equal the single hue gamut max at solved L', () => {
    const p = generatePalette([{ name: 'Blue', H: 250 }], white, dark, 'linear', null, 'even');
    for (let i = 0; i < 9; i++) {
      const color = p.rows[1]!.colors[i]!;
      const gamutMax = maxChroma(color.L, color.H);
      // Cap should be close to gamut max (within refinement tolerance)
      expect(Math.abs(color.C - gamutMax)).toBeLessThan(0.01);
    }
  });
});

describe('computeChromaCaps refinement', () => {
  it('caps are at or below gamut max at the solved L for each hue', () => {
    const { stops } = computeAPCAStops(white, dark);
    const hues = [{ H: 0 }, { H: 180 }];
    const caps = computeChromaCaps(stops, hues);

    for (let i = 0; i < stops.length; i++) {
      for (const hue of hues) {
        const solvedL = findLForTargetAPCAY(stops[i]!.apcaY, hue.H, caps[i]!);
        const gamutAtSolvedL = maxChroma(solvedL, hue.H);
        expect(caps[i]!).toBeLessThanOrEqual(gamutAtSolvedL + 0.005);
      }
    }
  });

  it('refined caps converge to a stable fixed point', () => {
    const { stops } = computeAPCAStops(white, dark);
    const hues = [{ H: 0 }];
    const caps = computeChromaCaps(stops, hues);

    // Verify: for each level, solving L at the cap gives a gamut max >= cap
    // (the cap is a valid fixed point)
    for (let i = 0; i < stops.length; i++) {
      const solvedL = findLForTargetAPCAY(stops[i]!.apcaY, 0, caps[i]!);
      const gamutAtSolvedL = maxChroma(solvedL, 0);
      expect(caps[i]).toBeLessThanOrEqual(gamutAtSolvedL + 0.005);
    }
  });

  it('two-hue caps are lower than or equal to single-hue caps', () => {
    const { stops } = computeAPCAStops(white, dark);
    const singleCaps = computeChromaCaps(stops, [{ H: 250 }]);
    const dualCaps = computeChromaCaps(stops, [{ H: 250 }, { H: 0 }]);

    for (let i = 0; i < stops.length; i++) {
      expect(dualCaps[i]!).toBeLessThanOrEqual(singleCaps[i]! + 0.001);
    }
  });
});
