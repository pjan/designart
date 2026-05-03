import { describe, expect, it } from 'vitest';
import { directedHausdorffDistance, discreteFrechetDistance, hausdorffDistance } from '../../src/lib/paths';

describe('path similarity metrics', () => {
  const a = [{ x: 0, y: 0 }, { x: 10, y: 0 }];
  const b = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }];

  it('handles empty and identical paths', () => {
    expect(hausdorffDistance([], [])).toBe(0);
    expect(hausdorffDistance(a, [])).toBe(Infinity);
    expect(hausdorffDistance(a, a)).toBe(0);
    expect(discreteFrechetDistance(a, a)).toBe(0);
  });

  it('computes directed and symmetric Hausdorff distance', () => {
    expect(directedHausdorffDistance(a, b)).toBe(0);
    expect(directedHausdorffDistance(b, a)).toBe(10);
    expect(hausdorffDistance(a, b)).toBe(10);
  });

  it('computes order-sensitive discrete Frechet distance and supports resampling', () => {
    expect(discreteFrechetDistance(a, [...a].reverse())).toBe(10);
    expect(discreteFrechetDistance(a, b, { resampleCount: 3 })).toBeGreaterThan(0);
  });
});

