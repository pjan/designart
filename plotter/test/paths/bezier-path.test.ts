import { describe, expect, it } from 'vitest';
import type { CubicBezier } from '../../src/lib/geometry';
import { polylineFromCubicBeziers } from '../../src/lib/paths';

function makeBezier(
  p0: [number, number], c0: [number, number],
  c1: [number, number], p1: [number, number],
): CubicBezier {
  return {
    p0: { x: p0[0], y: p0[1] },
    c0: { x: c0[0], y: c0[1] },
    c1: { x: c1[0], y: c1[1] },
    p1: { x: p1[0], y: p1[1] },
  };
}

describe('polylineFromCubicBeziers', () => {
  it('returns empty for empty input', () => {
    expect(polylineFromCubicBeziers([])).toEqual([]);
  });

  it('flattens a single bezier', () => {
    const b = makeBezier([0, 0], [1, 2], [3, 2], [4, 0]);
    const result = polylineFromCubicBeziers([b], { resolution: 4 });
    expect(result.length).toBe(5); // 4 segments = 5 points
    expect(result[0]!.x).toBeCloseTo(0);
    expect(result[0]!.y).toBeCloseTo(0);
    expect(result[result.length - 1]!.x).toBeCloseTo(4);
    expect(result[result.length - 1]!.y).toBeCloseTo(0);
  });

  it('drops duplicate join points between chained beziers by default', () => {
    const b1 = makeBezier([0, 0], [1, 1], [2, 1], [3, 0]);
    const b2 = makeBezier([3, 0], [4, -1], [5, -1], [6, 0]);
    const result = polylineFromCubicBeziers([b1, b2], { resolution: 4 });
    // 5 + 4 = 9 (first of b2 dropped because it equals last of b1)
    expect(result.length).toBe(9);
  });

  it('keeps duplicate join points when policy is keep', () => {
    const b1 = makeBezier([0, 0], [1, 1], [2, 1], [3, 0]);
    const b2 = makeBezier([3, 0], [4, -1], [5, -1], [6, 0]);
    const result = polylineFromCubicBeziers([b1, b2], { resolution: 4, duplicatePointPolicy: 'keep' });
    expect(result.length).toBe(10); // 5 + 5
  });

  it('does not drop non-duplicate endpoints', () => {
    const b1 = makeBezier([0, 0], [1, 1], [2, 1], [3, 0]);
    const b2 = makeBezier([3.5, 0], [4, -1], [5, -1], [6, 0]);
    const result = polylineFromCubicBeziers([b1, b2], { resolution: 4 });
    expect(result.length).toBe(10); // no drop because endpoints differ
  });

  it('supports adaptive tolerance', () => {
    const b = makeBezier([0, 0], [0, 10], [10, 10], [10, 0]);
    const result = polylineFromCubicBeziers([b], { adaptiveTolerance: 0.5 });
    expect(result.length).toBeGreaterThan(2);
    expect(result[0]!.x).toBeCloseTo(0);
    expect(result[result.length - 1]!.x).toBeCloseTo(10);
  });
});
