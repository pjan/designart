import { describe, it, expect } from 'vitest';
import { isInSrgbGamut, maxChroma } from '../../src/lib/color/gamut.js';

describe('isInSrgbGamut', () => {
  it('returns true for pure black', () => {
    expect(isInSrgbGamut([0, 0, 0])).toBe(true);
  });

  it('returns true for pure white', () => {
    expect(isInSrgbGamut([1, 0, 0])).toBe(true);
  });

  it('returns true for a mid-gray (zero chroma)', () => {
    expect(isInSrgbGamut([0.5, 0, 0])).toBe(true);
  });

  it('returns true for a in-gamut chromatic color', () => {
    // Conservative chroma (0.1) well within sRGB for any hue at mid lightness
    expect(isInSrgbGamut([0.55, 0.1, 250])).toBe(true);
  });

  it('returns false for out-of-gamut high chroma', () => {
    // Very high chroma at any lightness exceeds sRGB
    expect(isInSrgbGamut([0.5, 0.4, 250])).toBe(false);
  });
});

describe('maxChroma', () => {
  it('returns 0 for L=0 (black)', () => {
    expect(maxChroma(0, 250)).toBe(0);
  });

  it('returns 0 for L=1 (white)', () => {
    expect(maxChroma(1, 250)).toBe(0);
  });

  it('returns a positive value for mid lightness', () => {
    expect(maxChroma(0.5, 250)).toBeGreaterThan(0);
  });

  it('returned chroma is within sRGB gamut', () => {
    const c = maxChroma(0.6, 30);
    expect(isInSrgbGamut([0.6, c, 30])).toBe(true);
  });
});
