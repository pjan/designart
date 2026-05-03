import { describe, expect, it } from 'vitest';
import {
  arcBounds,
  arcToPolyline,
  circleIntersections,
  lineCircleIntersection,
  rayAABBIntersection,
  rayCircleIntersection,
  segmentCircleIntersection,
} from '../../src/lib/geometry';

describe('intersection helpers', () => {
  it('intersects rays and circles', () => {
    const result = rayCircleIntersection(
      { origin: { x: -10, y: 0 }, direction: { x: 1, y: 0 } },
      { type: 'circle', center: { x: 0, y: 0 }, radius: 5 },
    );
    expect(result.kind).toBe('intersect');
    expect(result.points).toHaveLength(2);
    expect(result.t[0]!).toBeCloseTo(5);
    expect(result.t[1]!).toBeCloseTo(15);
  });

  it('intersects lines and segments with circles', () => {
    const line = lineCircleIntersection(
      { a: { x: -10, y: 0 }, b: { x: 10, y: 0 } },
      { type: 'circle', center: { x: 0, y: 0 }, radius: 5 },
    );
    const segment = segmentCircleIntersection(
      { a: { x: -10, y: 0 }, b: { x: 10, y: 0 } },
      { type: 'circle', center: { x: 0, y: 0 }, radius: 5 },
    );
    expect(line.kind).toBe('intersect');
    expect(segment.kind).toBe('intersect');
  });

  it('intersects rays and AABBs', () => {
    const result = rayAABBIntersection(
      { origin: { x: -5, y: 5 }, direction: { x: 1, y: 0 } },
      { minX: 0, minY: 0, maxX: 10, maxY: 10 },
    );
    expect(result.kind).toBe('intersect');
    expect(result.points[0]!).toEqual({ x: 0, y: 5 });
    expect(result.points[1]!).toEqual({ x: 10, y: 5 });
  });

  it('computes circle-circle intersections', () => {
    const result = circleIntersections(
      { type: 'circle', center: { x: 0, y: 0 }, radius: 5 },
      { type: 'circle', center: { x: 8, y: 0 }, radius: 5 },
    );
    expect(result.kind).toBe('intersect');
    expect(result.points).toHaveLength(2);
    expect(result.points[0]!.x).toBeCloseTo(4);
  });

  it('computes arc bounds and polylines', () => {
    const arc = { center: { x: 0, y: 0 }, radius: 10, startAngle: 0, endAngle: Math.PI / 2 };
    const bounds = arcBounds(arc);
    const polyline = arcToPolyline(arc, 4);
    expect(bounds.minX).toBeCloseTo(0);
    expect(bounds.maxY).toBeCloseTo(10);
    expect(polyline).toHaveLength(5);
    expect(polyline[0]!.x).toBeCloseTo(10);
  });
});
