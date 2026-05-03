import { describe, expect, it } from 'vitest';
import {
  TAU,
  angleDifference,
  angleDistance,
  degrees,
  lerpAngle,
  normalizeAngle,
  normalizeAngleSigned,
  radians,
} from '../../src/lib/math';

describe('math angle helpers', () => {
  it('converts between degrees and radians', () => {
    expect(radians(180)).toBe(Math.PI);
    expect(degrees(Math.PI)).toBe(180);
  });

  it('normalizes angles to [0, TAU)', () => {
    expect(normalizeAngle(0)).toBe(0);
    expect(normalizeAngle(-Math.PI)).toBe(Math.PI);
    expect(normalizeAngle(TAU + 0.25)).toBeCloseTo(0.25);
  });

  it('normalizes signed angles to [-PI, PI)', () => {
    expect(normalizeAngleSigned(-Math.PI)).toBe(-Math.PI);
    expect(normalizeAngleSigned(0)).toBe(0);
    expect(normalizeAngleSigned(Math.PI)).toBe(-Math.PI);
    expect(normalizeAngleSigned(Math.PI + 0.25)).toBeCloseTo(-Math.PI + 0.25);
  });

  it('computes signed shortest angular differences and absolute distances', () => {
    expect(angleDifference(0.1, 6.2)).toBeCloseTo(-0.1831853071795866);
    expect(angleDifference(6.2, 0.1)).toBeCloseTo(0.1831853071795866);
    expect(angleDifference(0, Math.PI)).toBe(Math.PI);
    expect(angleDistance(0.1, 6.2)).toBeCloseTo(Math.abs(angleDifference(0.1, 6.2)));
  });

  it('interpolates angles across the wrap boundary', () => {
    const value = lerpAngle(6.2, 0.1, 0.5);
    expect(value).toBeCloseTo(normalizeAngle(6.2 + angleDifference(6.2, 0.1) * 0.5));
    expect(value).toBeLessThan(0.1);
  });

  it('normalizes lerpAngle endpoints for unnormalized inputs', () => {
    expect(lerpAngle(-0.25, TAU + 0.5, 0)).toBeCloseTo(normalizeAngle(-0.25));
    expect(lerpAngle(-0.25, TAU + 0.5, 1)).toBeCloseTo(normalizeAngle(TAU + 0.5));
  });
});
