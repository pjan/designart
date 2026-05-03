import { describe, expect, it } from 'vitest';
import {
  bestCandidatePoints,
  poissonDiskPoints,
  randomPointsInRect,
  variablePoissonDiskPoints,
} from '../../src/lib/sampling';
import { scalarFieldFromSampler } from '../../src/lib/scalarfield';
import { TestRng, bounds, expectInBounds } from './helpers';

function minPairDistance(points: readonly { x: number; y: number }[]): number {
  let min = Infinity;
  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      const a = points[i]!;
      const b = points[j]!;
      min = Math.min(min, Math.hypot(a.x - b.x, a.y - b.y));
    }
  }
  return min;
}

describe('poissonDiskPoints', () => {
  it('creates deterministic fixed-radius Poisson points', () => {
    const a = poissonDiskPoints({ bounds, spacing: 20, count: 8 }, { rng: new TestRng(2) });
    const b = poissonDiskPoints({ bounds, spacing: 20, count: 8 }, { rng: new TestRng(2) });
    expect(a.points).toEqual(b.points);
    expect(a.points.length).toBeGreaterThan(1);
    expect(minPairDistance(a.points)).toBeGreaterThanOrEqual(19.99);
    a.points.forEach(expectInBounds);
  });

  it('creates variable-radius Poisson points conservatively', () => {
    const result = variablePoissonDiskPoints({
      bounds,
      minSpacing: 8,
      maxSpacing: 24,
      count: 8,
      density: scalarFieldFromSampler((x) => (x > 50 ? 1 : 0), { kind: 'formula', rangeKind: 'unit' }),
    }, { rng: new TestRng(2) });
    expect(result.points.length).toBeGreaterThan(1);
    result.points.forEach(expectInBounds);
  });

  it('throws on invalid spacing', () => {
    expect(() => poissonDiskPoints({ bounds, spacing: 0, count: 1 }, { rng: new TestRng() }))
      .toThrow(/spacing/i);
  });

  it('reports maxAttempts when the global attempt budget is exhausted', () => {
    const result = poissonDiskPoints({
      bounds,
      spacing: 8,
      count: 20,
      maxAttempts: 3,
    }, { rng: new TestRng(2) });

    expect(result.terminatedBy).toBe('maxAttempts');
    expect(result.attempts).toBe(3);
  });
});

describe('bestCandidatePoints', () => {
  it('always terminates by count and reports candidate attempts', () => {
    const result = bestCandidatePoints({ bounds, count: 10, candidatesPerPoint: 5 }, { rng: new TestRng(3) });
    expect(result.points).toHaveLength(10);
    expect(result.terminatedBy).toBe('count');
    expect(result.attempts).toBe(1 + 9 * 5);
    result.points.forEach(expectInBounds);
  });

  it('improves minimum spacing over a comparable random set for a fixed seed', () => {
    const best = bestCandidatePoints({ bounds, count: 20, candidatesPerPoint: 20 }, { rng: new TestRng(5) });
    const random = randomPointsInRect({ bounds, count: 20 }, { rng: new TestRng(5) });
    expect(minPairDistance(best.points)).toBeGreaterThan(minPairDistance(random));
  });
});
