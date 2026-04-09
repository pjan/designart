import { describe, it, expect } from 'vitest';
import {
  isInSrgbGamut,
  maxChroma,
  gamutBoundary,
  chromaticLightnessRange,
  chromaBoundaryForRange,
  chromaticRangesForHues,
  maxChromaAtPoints,
} from '../../src/lib/color/gamut.js';

describe('isInSrgbGamut', () => {
  it('returns true for achromatic mid-gray', () => {
    expect(isInSrgbGamut([0.5, 0, 0])).toBe(true);
  });

  it('returns false for obviously out-of-gamut high chroma', () => {
    expect(isInSrgbGamut([0.5, 0.4, 30])).toBe(false);
  });

  it('returns true for black and white', () => {
    expect(isInSrgbGamut([0, 0, 0])).toBe(true);
    expect(isInSrgbGamut([1, 0, 0])).toBe(true);
  });
});

describe('maxChroma', () => {
  it('returns 0 at L=0 and L=1', () => {
    expect(maxChroma(0, 30)).toBe(0);
    expect(maxChroma(1, 30)).toBe(0);
  });

  it('returns a positive value for mid-lightness', () => {
    const mc = maxChroma(0.5, 30);
    expect(mc).toBeGreaterThan(0);
    expect(mc).toBeLessThanOrEqual(0.4);
  });

  it('found chroma is within gamut', () => {
    const L = 0.6;
    const H = 250; // blue
    const mc = maxChroma(L, H);
    expect(isInSrgbGamut([L, mc, H])).toBe(true);
    // Slightly above limit should be out of gamut
    if (mc > 0.001) {
      expect(isInSrgbGamut([L, mc + 0.01, H])).toBe(false);
    }
  });
});

describe('gamutBoundary', () => {
  it('returns steps+1 entries', () => {
    const result = gamutBoundary(30, 10);
    expect(result).toHaveLength(11);
  });

  it('starts at L=0 and ends at L=1', () => {
    const result = gamutBoundary(30, 10);
    expect(result[0]!.L).toBe(0);
    expect(result[10]!.L).toBe(1);
  });

  it('maxC is 0 at L=0 and L=1', () => {
    const result = gamutBoundary(30, 100);
    expect(result[0]!.maxC).toBe(0);
    expect(result[100]!.maxC).toBe(0);
  });

  it('maxC peaks somewhere in the middle', () => {
    const result = gamutBoundary(30, 100);
    const maxVal = Math.max(...result.map((r) => r.maxC));
    expect(maxVal).toBeGreaterThan(0.1);
  });
});

describe('chromaticLightnessRange', () => {
  it('returns full range for null hue', () => {
    expect(chromaticLightnessRange(null)).toEqual({ lMin: 0, lMax: 1 });
    expect(chromaticLightnessRange(undefined)).toEqual({ lMin: 0, lMax: 1 });
  });

  it('returns a narrower range for a chromatic hue', () => {
    const { lMin, lMax } = chromaticLightnessRange(30);
    expect(lMin).toBeGreaterThan(0);
    expect(lMax).toBeLessThan(1);
    expect(lMin).toBeLessThan(lMax);
  });
});

describe('chromaBoundaryForRange', () => {
  it('returns steps+1 entries', () => {
    const result = chromaBoundaryForRange(30, 0.1, 0.9, 10);
    expect(result).toHaveLength(11);
  });

  it('returns all-zero maxC for null hue', () => {
    const result = chromaBoundaryForRange(null, 0.1, 0.9, 5);
    result.forEach((r) => expect(r.maxC).toBe(0));
  });

  it('L values span [lStart, lEnd]', () => {
    const result = chromaBoundaryForRange(30, 0.2, 0.8, 4);
    expect(result[0]!.L).toBeCloseTo(0.2, 6);
    expect(result[4]!.L).toBeCloseTo(0.8, 6);
  });
});

describe('chromaticRangesForHues', () => {
  it('returns one entry per hue', () => {
    const result = chromaticRangesForHues([30, 150, 250]);
    expect(result).toHaveLength(3);
    expect(result[0]!.hue).toBe(30);
    expect(result[1]!.hue).toBe(150);
    expect(result[2]!.hue).toBe(250);
  });

  it('each range has lMin < lMax', () => {
    const result = chromaticRangesForHues([30, 150, 250]);
    result.forEach((r) => expect(r.lMin).toBeLessThan(r.lMax));
  });
});

describe('maxChromaAtPoints', () => {
  it('returns one value per point', () => {
    const points = [
      { hue: 30, L: 0.5 },
      { hue: 150, L: 0.6 },
    ];
    const result = maxChromaAtPoints(points);
    expect(result).toHaveLength(2);
  });

  it('returns 0 at L=0 and L=1', () => {
    const result = maxChromaAtPoints([
      { hue: 30, L: 0 },
      { hue: 30, L: 1 },
    ]);
    expect(result[0]).toBe(0);
    expect(result[1]).toBe(0);
  });

  it('returns positive chroma in mid range', () => {
    const result = maxChromaAtPoints([{ hue: 30, L: 0.5 }]);
    expect(result[0]).toBeGreaterThan(0);
  });
});
