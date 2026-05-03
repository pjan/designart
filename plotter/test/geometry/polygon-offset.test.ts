import { describe, expect, it } from 'vitest';
import {
  polygonArea,
  polygonOffset,
  polygonShrink,
  roundPolygonCorners,
} from '../../src/lib/geometry';

describe('polygon offset helpers', () => {
  const square = [
    { x: 0, y: 0 },
    { x: 10, y: 0 },
    { x: 10, y: 10 },
    { x: 0, y: 10 },
  ];

  it('expands a square with miter joins', () => {
    const expanded = polygonOffset(square, 1);
    expect(expanded).toHaveLength(4);
    expect(Math.min(...expanded.map((point) => point.x))).toBeCloseTo(-1);
    expect(Math.max(...expanded.map((point) => point.x))).toBeCloseTo(11);
    expect(polygonArea(expanded)).toBeGreaterThan(polygonArea(square));
  });

  it('shrinks a square', () => {
    const shrunk = polygonShrink(square, 1);
    expect(shrunk).toHaveLength(4);
    expect(Math.min(...shrunk.map((point) => point.x))).toBeCloseTo(1);
    expect(Math.max(...shrunk.map((point) => point.x))).toBeCloseTo(9);
    expect(polygonArea(shrunk)).toBeLessThan(polygonArea(square));
  });

  it('supports bevel and round offset joins', () => {
    expect(polygonOffset(square, 1, { join: 'bevel' }).length).toBeGreaterThan(4);
    expect(polygonOffset(square, 1, { join: 'round', arcSegments: 4 }).length).toBeGreaterThan(4);
  });

  it('rounds polygon corners by adding arc samples', () => {
    const rounded = roundPolygonCorners(square, 2, { segments: 4 });
    expect(rounded.length).toBeGreaterThan(square.length);
    expect(polygonArea(rounded)).toBeGreaterThan(0);
  });

  it('handles degenerate inputs gracefully', () => {
    expect(polygonOffset([], 1)).toEqual([]);
    expect(roundPolygonCorners(square, 0)).toEqual(square);
  });
});
