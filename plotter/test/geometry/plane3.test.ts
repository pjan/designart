import { describe, expect, it } from 'vitest';
import {
  orientPlanesTowardPoint3,
  plane3,
  plane3ContainsPoint,
  plane3ProjectPoint,
  plane3SignedDistance,
  pointInConvexPlanes3,
  pointInHalfSpace3,
} from '../../src/lib/geometry';

describe('geometry plane3 helpers', () => {
  it('constructs normalized planes and computes signed distance', () => {
    const plane = plane3({ x: 0, y: 2, z: 0 }, { x: 0, y: 2, z: 0 });
    expect(plane.normal).toEqual({ x: 0, y: 1, z: 0 });
    expect(plane3SignedDistance(plane, { x: 5, y: 7, z: 2 })).toBe(5);
    expect(plane3ContainsPoint(plane, { x: 1, y: 2, z: 9 })).toBe(true);
    expect(plane3ContainsPoint(plane, { x: 1, y: 2.000000001, z: 9 })).toBe(true);
    expect(plane3ContainsPoint(plane, { x: 1, y: 2.01, z: 9 }, 1e-6)).toBe(false);
  });

  it('projects points onto planes', () => {
    expect(plane3ProjectPoint(plane3({ x: 0, y: 2, z: 0 }, { x: 0, y: 1, z: 0 }), { x: 4, y: 9, z: 6 })).toEqual({
      x: 4,
      y: 2,
      z: 6,
    });
  });

  it('checks inward-facing half spaces and convex plane sets', () => {
    const planes = [
      plane3({ x: -1, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }),
      plane3({ x: 1, y: 0, z: 0 }, { x: -1, y: 0, z: 0 }),
      plane3({ x: 0, y: -1, z: 0 }, { x: 0, y: 1, z: 0 }),
      plane3({ x: 0, y: 1, z: 0 }, { x: 0, y: -1, z: 0 }),
    ];

    expect(pointInHalfSpace3({ x: 0, y: 0, z: 0 }, planes[0]!)).toBe(true);
    expect(pointInHalfSpace3({ x: -2, y: 0, z: 0 }, planes[0]!)).toBe(false);
    expect(pointInConvexPlanes3({ x: 0, y: 0, z: 25 }, planes)).toBe(true);
    expect(pointInConvexPlanes3({ x: 2, y: 0, z: 0 }, planes)).toBe(false);
  });

  it('orients planes toward a target without mutating inputs', () => {
    const original = [plane3({ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 })];
    const oriented = orientPlanesTowardPoint3(original, { x: 3, y: 0, z: 0 });

    expect(oriented[0]?.normal).toEqual({ x: 1, y: 0, z: 0 });
    expect(original[0]?.normal).toEqual({ x: 0, y: 1, z: 0 });
  });
});
