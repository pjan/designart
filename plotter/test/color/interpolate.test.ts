import { describe, expect, it } from 'vitest';
import { interpolateHex, lerpHsl, lerpRgb } from '../../src/lib/color/index.js';

describe('color interpolation', () => {
  it('linearly interpolates RGB tuples', () => {
    expect(lerpRgb([0, 0, 0], [1, 1, 1], 0.25)).toEqual([0.25, 0.25, 0.25]);
  });

  it('interpolates HSL hue across the shortest wraparound path', () => {
    const result = lerpHsl([350 / 360, 1, 0.5], [10 / 360, 1, 0.5], 0.5);
    expect(result[0]).toBeCloseTo(0);
  });

  it('interpolates hex in RGB space by default', () => {
    expect(interpolateHex('#000000', '#ffffff', 0.5)).toBe('#808080');
  });

  it('supports Lab interpolation', () => {
    expect(interpolateHex('#000000', '#ffffff', 0.5, { space: 'lab' })).toMatch(/^#[0-9a-f]{6}$/);
  });
});
