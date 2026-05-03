import { describe, expect, it } from 'vitest';
import {
  brightestIndex,
  contrastRatio,
  distanceHsl,
  lightnessStdDev,
  nearestColors,
  relativeLuminance,
} from '../../src/lib/color/index.js';

describe('color metrics', () => {
  it('computes relative luminance and contrast', () => {
    expect(relativeLuminance([0, 0, 0])).toBe(0);
    expect(relativeLuminance([1, 1, 1])).toBeCloseTo(1);
    expect(contrastRatio([0, 0, 0], [1, 1, 1])).toBeCloseTo(21);
  });

  it('computes circular HSL distance', () => {
    expect(distanceHsl([350 / 360, 1, 0.5], [10 / 360, 1, 0.5])).toBeLessThan(0.06);
  });

  it('finds nearest colors by HSL distance', () => {
    expect(nearestColors(['#ff0000', '#00ff00', '#0000ff'], '#fa1010', { count: 1 })).toEqual(['#ff0000']);
  });

  it('computes lightness stats', () => {
    expect(lightnessStdDev(['#000000', '#ffffff'])).toBeGreaterThan(0.4);
    expect(brightestIndex(['#000000', '#ffffff', '#808080'])).toBe(1);
  });
});
