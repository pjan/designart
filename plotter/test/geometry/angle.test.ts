import { describe, expect, it } from 'vitest';
import {
  TAU,
  normalizeAngle,
} from '../../src/lib/math';
import {
  angleClockwiseDistance,
  angleCounterClockwiseDistance,
  angleDifference,
  angleDistance,
  angleNormalize,
  angleNormalizeSigned,
  angleWithin,
  lerpAngle,
} from '../../src/lib/geometry';

describe('geometry angle helpers', () => {
  it('wraps angles through geometry-facing aliases', () => {
    expect(angleNormalize(0)).toBe(0);
    expect(angleNormalize(TAU)).toBe(0);
    expect(angleNormalize(-Math.PI)).toBe(Math.PI);
    expect(angleNormalizeSigned(Math.PI)).toBe(-Math.PI);
    expect(angleNormalizeSigned(Math.PI + 0.25)).toBeCloseTo(-Math.PI + 0.25);
  });

  it('preserves the signed shortest-arc contract from math', () => {
    expect(angleDifference(0.1, 6.2)).toBeCloseTo(-0.1831853071795866);
    expect(angleDifference(6.2, 0.1)).toBeCloseTo(0.1831853071795866);
    expect(angleDifference(0, Math.PI)).toBe(Math.PI);
    expect(angleDifference(Math.PI, 0)).toBe(Math.PI);
    expect(angleDistance(0.1, 6.2)).toBeCloseTo(Math.abs(angleDifference(0.1, 6.2)));
  });

  it('interpolates along the shortest arc and handles multi-wrap inputs', () => {
    expect(lerpAngle(-0.25, TAU + 0.5, 0)).toBeCloseTo(angleNormalize(-0.25));
    expect(lerpAngle(-0.25, TAU + 0.5, 1)).toBeCloseTo(angleNormalize(TAU + 0.5));
    expect(lerpAngle(TAU * 4 + 0.1, -TAU * 3 + 0.3, 0.5)).toBeCloseTo(0.2);
  });

  it('compares angles with an explicit distance threshold', () => {
    expect(angleWithin(0.1, 0.2, 0.11)).toBe(true);
    expect(angleWithin(0.1, 0.2, 0.09)).toBe(false);
    expect(angleWithin(0.1, 0.1, -1)).toBe(true);
    expect(angleWithin(0.1, 0.1001, -1)).toBe(false);
  });

  it('computes directional distances using math convention', () => {
    expect(angleCounterClockwiseDistance(0, Math.PI / 2)).toBeCloseTo(Math.PI / 2);
    expect(angleClockwiseDistance(0, Math.PI / 2)).toBeCloseTo(TAU - Math.PI / 2);
    expect(angleCounterClockwiseDistance(Math.PI / 2, 0)).toBeCloseTo(TAU - Math.PI / 2);
    expect(angleClockwiseDistance(Math.PI / 2, 0)).toBeCloseTo(Math.PI / 2);
    expect(angleClockwiseDistance(0, Math.PI)).toBe(Math.PI);
    expect(angleCounterClockwiseDistance(0, Math.PI)).toBe(Math.PI);
  });

  it('reuses math normalization semantics rather than forking behavior', () => {
    const inputs = [-TAU * 3.5, -Math.PI, -0.1, 0, Math.PI, TAU * 2.25];
    for (const input of inputs) expect(angleNormalize(input)).toBe(normalizeAngle(input));
  });
});
