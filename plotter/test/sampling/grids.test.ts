import { describe, expect, it } from 'vitest';
import { gridPoints, hexGridPoints } from '../../src/lib/sampling';
import { TestRng, bounds, expectInBounds } from './helpers';

describe('grid sampling', () => {
  it('creates canvas-aligned grid points without runtime', () => {
    const points = gridPoints({ bounds, spacing: 25 });
    expect(points.length).toBeGreaterThan(0);
    points.forEach(expectInBounds);
  });

  it('creates deterministic jittered grid points with runtime', () => {
    const a = gridPoints({ bounds, spacing: 25, jitterSigma: 2 }, { rng: new TestRng(3) });
    const b = gridPoints({ bounds, spacing: 25, jitterSigma: 2 }, { rng: new TestRng(3) });
    expect(a).toEqual(b);
  });

  it('throws when jitter needs an rng', () => {
    expect(() => gridPoints({ bounds, spacing: 25, jitterSigma: 1 })).toThrow(/rng/i);
  });

  it('creates hex and rotated grids within bounds', () => {
    const hex = hexGridPoints({ bounds, spacing: 25 });
    const rotated = gridPoints({ bounds, spacing: 25, alignment: { mode: 'angle', angle: Math.PI / 4 } });
    expect(hex.length).toBeGreaterThan(0);
    expect(rotated.length).toBeGreaterThan(0);
    hex.forEach(expectInBounds);
    rotated.forEach(expectInBounds);
  });
});

