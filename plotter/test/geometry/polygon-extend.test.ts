import { describe, expect, it } from 'vitest';
import {
  closestPointOnPolygon,
  convexHull,
  isClockwise,
  isConvex,
  polygonContainsWithBoundary,
  polygonEdges,
  polygonPerimeter,
} from '../../src/lib/geometry';

describe('convexHull', () => {
  it('returns 4 vertices for a square point set', () => {
    const points = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 10 },
      { x: 0, y: 10 },
    ];
    const hull = convexHull(points);
    expect(hull).toHaveLength(4);
  });

  it('returns 3 vertices for a triangle', () => {
    const hull = convexHull([
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 5, y: 10 },
    ]);
    expect(hull).toHaveLength(3);
  });

  it('excludes interior points', () => {
    const points = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 10 },
      { x: 0, y: 10 },
      { x: 5, y: 5 }, // interior
      { x: 3, y: 3 }, // interior
    ];
    const hull = convexHull(points);
    expect(hull).toHaveLength(4);
  });

  it('returns empty for collinear points', () => {
    const hull = convexHull([
      { x: 0, y: 0 },
      { x: 5, y: 0 },
      { x: 10, y: 0 },
    ]);
    expect(hull).toEqual([]);
  });

  it('returns empty for fewer than 3 points', () => {
    expect(convexHull([])).toEqual([]);
    expect(convexHull([{ x: 0, y: 0 }])).toEqual([]);
    expect(convexHull([{ x: 0, y: 0 }, { x: 1, y: 1 }])).toEqual([]);
  });

  it('handles duplicate points', () => {
    const hull = convexHull([
      { x: 0, y: 0 },
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 10 },
      { x: 0, y: 10 },
    ]);
    expect(hull).toHaveLength(4);
  });

  it('throws for NaN/Infinity coordinates', () => {
    expect(() => convexHull([{ x: NaN, y: 0 }])).toThrow();
    expect(() => convexHull([{ x: 0, y: Infinity }])).toThrow();
  });

  it('produces a hull that contains all original points', () => {
    const points = Array.from({ length: 50 }, (_, i) => ({
      x: Math.cos(i * 0.7) * (10 + (i % 5)),
      y: Math.sin(i * 0.7) * (10 + (i % 5)),
    }));
    const hull = convexHull(points);
    expect(hull.length).toBeGreaterThanOrEqual(3);
    // all hull vertices should be in the original set
    for (const v of hull) {
      expect(points.some((p) => Math.abs(p.x - v.x) < 1e-9 && Math.abs(p.y - v.y) < 1e-9)).toBe(true);
    }
  });
});

describe('polygonPerimeter', () => {
  it('computes unit square perimeter as 4', () => {
    const square = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 1 },
      { x: 0, y: 1 },
    ];
    expect(polygonPerimeter(square)).toBeCloseTo(4);
  });

  it('computes equilateral triangle perimeter', () => {
    const s = 10;
    const h = (s * Math.sqrt(3)) / 2;
    const tri = [
      { x: 0, y: 0 },
      { x: s, y: 0 },
      { x: s / 2, y: h },
    ];
    expect(polygonPerimeter(tri)).toBeCloseTo(3 * s);
  });

  it('returns 0 for fewer than 2 points', () => {
    expect(polygonPerimeter([])).toBe(0);
    expect(polygonPerimeter([{ x: 0, y: 0 }])).toBe(0);
  });

  it('returns doubled distance for 2 points', () => {
    expect(polygonPerimeter([{ x: 0, y: 0 }, { x: 3, y: 4 }])).toBeCloseTo(10);
  });
});

describe('isConvex', () => {
  it('returns true for a regular pentagon', () => {
    const pentagon = Array.from({ length: 5 }, (_, i) => ({
      x: Math.cos((2 * Math.PI * i) / 5),
      y: Math.sin((2 * Math.PI * i) / 5),
    }));
    expect(isConvex(pentagon)).toBe(true);
  });

  it('returns false for an L-shape', () => {
    const lShape = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 5 },
      { x: 5, y: 5 },
      { x: 5, y: 10 },
      { x: 0, y: 10 },
    ];
    expect(isConvex(lShape)).toBe(false);
  });

  it('returns true for a triangle', () => {
    expect(isConvex([
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 5, y: 10 },
    ])).toBe(true);
  });

  it('returns false for collinear edges', () => {
    const rect = [
      { x: 0, y: 0 },
      { x: 5, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 10 },
      { x: 0, y: 10 },
    ];
    expect(isConvex(rect)).toBe(false);
  });

  it('returns false for fewer than 3 points', () => {
    expect(isConvex([])).toBe(false);
    expect(isConvex([{ x: 0, y: 0 }])).toBe(false);
    expect(isConvex([{ x: 0, y: 0 }, { x: 1, y: 0 }])).toBe(false);
  });
});

describe('isClockwise', () => {
  it('returns true for CW (positive signed area) winding', () => {
    // CCW in math coords = positive signed area = isClockwise returns true
    const ccwSquare = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 10 },
      { x: 0, y: 10 },
    ];
    expect(isClockwise(ccwSquare)).toBe(true);
  });

  it('returns false for CCW (negative signed area) winding', () => {
    const cwSquare = [
      { x: 0, y: 10 },
      { x: 10, y: 10 },
      { x: 10, y: 0 },
      { x: 0, y: 0 },
    ];
    expect(isClockwise(cwSquare)).toBe(false);
  });
});

describe('polygonEdges', () => {
  it('returns 4 edges for a square', () => {
    const square = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 1 },
      { x: 0, y: 1 },
    ];
    const edges = polygonEdges(square);
    expect(edges).toHaveLength(4);
    expect(edges[0]).toEqual({ a: { x: 0, y: 0 }, b: { x: 1, y: 0 } });
    expect(edges[3]).toEqual({ a: { x: 0, y: 1 }, b: { x: 0, y: 0 } });
  });

  it('returns empty for fewer than 2 points', () => {
    expect(polygonEdges([])).toEqual([]);
    expect(polygonEdges([{ x: 0, y: 0 }])).toEqual([]);
  });

  it('returns 2 edges for 2 points', () => {
    const edges = polygonEdges([{ x: 0, y: 0 }, { x: 1, y: 0 }]);
    expect(edges).toHaveLength(2);
  });
});

describe('polygonContainsWithBoundary', () => {
  const square = [
    { x: 0, y: 0 },
    { x: 10, y: 0 },
    { x: 10, y: 10 },
    { x: 0, y: 10 },
  ];

  it('returns true for point on edge', () => {
    expect(polygonContainsWithBoundary({ x: 5, y: 0 }, square)).toBe(true);
  });

  it('returns true for point at vertex', () => {
    expect(polygonContainsWithBoundary({ x: 0, y: 0 }, square)).toBe(true);
  });

  it('returns true for interior point', () => {
    expect(polygonContainsWithBoundary({ x: 5, y: 5 }, square)).toBe(true);
  });

  it('returns false for point outside', () => {
    expect(polygonContainsWithBoundary({ x: 15, y: 5 }, square)).toBe(false);
  });
});

describe('closestPointOnPolygon', () => {
  const square = [
    { x: 0, y: 0 },
    { x: 10, y: 0 },
    { x: 10, y: 10 },
    { x: 0, y: 10 },
  ];

  it('finds closest point on edge for centroid', () => {
    const result = closestPointOnPolygon({ x: 5, y: 5 }, square);
    expect(result.distanceSq).toBeCloseTo(25);
  });

  it('finds closest point for external point', () => {
    const result = closestPointOnPolygon({ x: 15, y: 5 }, square);
    expect(result.point.x).toBeCloseTo(10);
    expect(result.point.y).toBeCloseTo(5);
    expect(Math.sqrt(result.distanceSq)).toBeCloseTo(5);
  });

  it('returns edge index', () => {
    const result = closestPointOnPolygon({ x: 15, y: 5 }, square);
    expect(result.edgeIndex).toBe(1); // edge from (10,0) to (10,10)
  });
});
