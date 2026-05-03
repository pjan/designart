import { describe, expect, it } from 'vitest';
import {
  inverseLerp,
  lerp,
  mapRange,
  mapRangeClamped,
  remap,
  unlerp,
} from '../../src/lib/math';

describe('math interpolation helpers', () => {
  it('linearly interpolates without clamping', () => {
    expect(lerp(10, 20, 0.25)).toBe(12.5);
    expect(lerp(10, 20, -1)).toBe(0);
    expect(lerp(10, 20, 2)).toBe(30);
  });

  it('uses the stable lerp form for large same-sign values', () => {
    const a = 1e16;
    const b = 1e16 + 2;
    expect(lerp(a, b, 0.5)).toBe(a * 0.5 + b * 0.5);
  });

  it('computes inverse lerp and aliases degenerate ranges to zero', () => {
    expect(inverseLerp(10, 20, 12.5)).toBe(0.25);
    expect(unlerp(10, 20, 12.5)).toBe(0.25);
    expect(inverseLerp(10, 10, 12.5)).toBe(0);
  });

  it('maps ranges and returns outMin for degenerate input ranges', () => {
    expect(mapRange(5, 0, 10, 100, 200)).toBe(150);
    expect(remap(5, 0, 10, 100, 200)).toBe(150);
    expect(mapRange(5, 10, 10, 100, 200)).toBe(100);
  });

  it('maps and clamps normal or reversed output ranges', () => {
    expect(mapRangeClamped(15, 0, 10, 100, 200)).toBe(200);
    expect(mapRangeClamped(-5, 0, 10, 100, 200)).toBe(100);
    expect(mapRangeClamped(15, 0, 10, 200, 100)).toBe(100);
    expect(mapRangeClamped(-5, 0, 10, 200, 100)).toBe(200);
  });
});
