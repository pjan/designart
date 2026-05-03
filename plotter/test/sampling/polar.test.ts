import { describe, expect, it } from 'vitest';
import {
  concentricRingPoints,
  equalAreaRadii,
  latticePoints,
  polarGridPoints,
  spiralPoints,
} from '../../src/lib/sampling';
import { TestRng, bounds, expectInBounds } from './helpers';

describe('polar sampling helpers', () => {
  it('creates concentric ring points with optional ring offsets', () => {
    const points = concentricRingPoints({
      center: { x: 50, y: 50 },
      radii: [10, 20],
      angleStep: Math.PI / 2,
      offsetAlternateRings: true,
      bounds,
    });
    expect(points).toHaveLength(8);
    points.forEach(expectInBounds);
  });

  it('computes equal-area radii', () => {
    const radii = equalAreaRadii({ center: { x: 0, y: 0 }, minRadius: 0, maxRadius: 10, ringCount: 4 });
    expect(radii).toHaveLength(4);
    expect(radii[0]).toBeCloseTo(5);
    expect(radii[3]).toBeCloseTo(10);
  });

  it('creates polar grid points within bounds', () => {
    const points = polarGridPoints({
      center: { x: 50, y: 50 },
      radialStep: 20,
      angularStep: Math.PI / 2,
      minRadius: 0,
      maxRadius: 40,
      bounds,
    });
    expect(points.length).toBeGreaterThan(0);
    points.forEach(expectInBounds);
  });

  it('creates clockwise and counter-clockwise spirals', () => {
    const ccw = spiralPoints({ center: { x: 50, y: 50 }, turns: 2, pointsPerTurn: 8, radiusEnd: 30, handedness: 'ccw' });
    const cw = spiralPoints({ center: { x: 50, y: 50 }, turns: 2, pointsPerTurn: 8, radiusEnd: 30, handedness: 'cw' });
    expect(ccw).toHaveLength(16);
    expect(cw).toHaveLength(16);
    expect(ccw[1]!.y).toBeGreaterThan(50);
    expect(cw[1]!.y).toBeLessThan(50);
  });

  it('creates deterministic jittered lattice points', () => {
    const a = latticePoints({ kind: 'triangular', bounds, spacing: 20, jitterSigma: 1 }, { rng: new TestRng(7) });
    const b = latticePoints({ kind: 'triangular', bounds, spacing: 20, jitterSigma: 1 }, { rng: new TestRng(7) });
    expect(a).toEqual(b);
    expect(a.length).toBeGreaterThan(0);
    a.forEach(expectInBounds);
  });

  it('throws when jitter requires a runtime', () => {
    expect(() => concentricRingPoints({ center: { x: 0, y: 0 }, radii: [10], jitter: 1 })).toThrow(/rng/i);
    expect(() => latticePoints({ kind: 'square', bounds, spacing: 20, jitterSigma: 1 })).toThrow(/rng/i);
  });
});
