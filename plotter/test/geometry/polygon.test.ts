import { describe, expect, it } from 'vitest';
import { pointInPolygon, polygonArea, polygonCentroid, signedPolygonArea } from '../../src/lib/geometry';

describe('geometry polygon helpers', () => {
  const square = [
    { x: 0, y: 0 },
    { x: 10, y: 0 },
    { x: 10, y: 10 },
    { x: 0, y: 10 },
  ];

  it('reports signed and unsigned area separately', () => {
    expect(signedPolygonArea(square)).toBeCloseTo(100);
    expect(signedPolygonArea([...square].reverse())).toBeCloseTo(-100);
    expect(polygonArea([...square].reverse())).toBeCloseTo(100);
  });

  it('computes centroid independent of winding', () => {
    expect(polygonCentroid(square)).toEqual({ x: 5, y: 5 });
    expect(polygonCentroid([...square].reverse())).toEqual({ x: 5, y: 5 });
  });

  it('tests point containment for convex and concave polygons', () => {
    expect(pointInPolygon({ x: 5, y: 5 }, square)).toBe(true);
    expect(pointInPolygon({ x: 15, y: 5 }, square)).toBe(false);

    const lShape = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 5 },
      { x: 5, y: 5 },
      { x: 5, y: 10 },
      { x: 0, y: 10 },
    ];
    expect(pointInPolygon({ x: 2, y: 8 }, lShape)).toBe(true);
    expect(pointInPolygon({ x: 8, y: 8 }, lShape)).toBe(false);
  });
});
