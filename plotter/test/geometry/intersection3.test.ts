import { describe, expect, it } from 'vitest';
import {
  linePlaneIntersection,
  lineSphereIntersection,
  rayAABB3Intersection,
  rayPlaneIntersection,
  raySphereIntersection,
  segmentPlaneIntersection,
  segmentSphereIntersection,
} from '../../src/lib/geometry';

describe('geometry 3D intersections', () => {
  it('intersects rays, lines, and segments with planes', () => {
    const plane = { point: { x: 0, y: 0, z: 2 }, normal: { x: 0, y: 0, z: 1 } };
    expect(rayPlaneIntersection({ origin: { x: 0, y: 0, z: 0 }, direction: { x: 0, y: 0, z: 1 } }, plane)).toEqual({
      kind: 'tangent',
      points: [{ x: 0, y: 0, z: 2 }],
      t: [2],
    });
    expect(linePlaneIntersection({ a: { x: 0, y: 0, z: 5 }, b: { x: 0, y: 0, z: 3 } }, plane).t[0]).toBeCloseTo(1.5);
    expect(segmentPlaneIntersection({ a: { x: 0, y: 0, z: 0 }, b: { x: 0, y: 0, z: 4 } }, plane).points[0]).toEqual({ x: 0, y: 0, z: 2 });
    expect(segmentPlaneIntersection({ a: { x: 0, y: 0, z: 0 }, b: { x: 0, y: 0, z: 1 } }, plane).kind).toBe('none');
  });

  it('intersects rays, lines, and segments with spheres', () => {
    const sphere = { type: 'sphere' as const, center: { x: 0, y: 0, z: 0 }, radius: 2 };
    expect(raySphereIntersection({ origin: { x: -4, y: 0, z: 0 }, direction: { x: 1, y: 0, z: 0 } }, sphere).t).toEqual([2, 6]);
    expect(lineSphereIntersection({ a: { x: -4, y: 2, z: 0 }, b: { x: 4, y: 2, z: 0 } }, sphere).kind).toBe('tangent');
    expect(segmentSphereIntersection({ a: { x: -4, y: 0, z: 0 }, b: { x: 4, y: 0, z: 0 } }, sphere).points).toEqual([
      { x: -2, y: 0, z: 0 },
      { x: 2, y: 0, z: 0 },
    ]);
    expect(segmentSphereIntersection({ a: { x: -4, y: 0, z: 0 }, b: { x: -3, y: 0, z: 0 } }, sphere).kind).toBe('none');
  });

  it('intersects rays with 3D AABBs', () => {
    const aabb = { minX: -1, minY: -1, minZ: -1, maxX: 1, maxY: 1, maxZ: 1 };
    const hit = rayAABB3Intersection({ origin: { x: -3, y: 0, z: 0 }, direction: { x: 1, y: 0, z: 0 } }, aabb);
    expect(hit.points).toEqual([{ x: -1, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }]);
    expect(hit.t).toEqual([2, 4]);
    expect(rayAABB3Intersection({ origin: { x: -3, y: 3, z: 0 }, direction: { x: 1, y: 0, z: 0 } }, aabb).kind).toBe('none');
    expect(rayAABB3Intersection({ origin: { x: 0, y: 0, z: 0 }, direction: { x: 0, y: 0, z: 0 } }, aabb).kind).toBe('none');
  });
});
