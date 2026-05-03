import { describe, expect, it } from 'vitest';
import {
  aabb3Center,
  aabb3ContainsPoint,
  aabb3ForPoints,
  aabb3ForSegment,
  aabb3ForSphere,
  aabb3Intersects,
  aabb3Size,
  expandAABB3,
  normalizeAABB3,
  unionAABB3,
} from '../../src/lib/geometry';

describe('geometry 3D bounds', () => {
  it('normalizes inverted bounds without clamping', () => {
    expect(normalizeAABB3({ minX: 10, minY: 20, minZ: 30, maxX: -5, maxY: -2, maxZ: 4 })).toEqual({
      minX: -5,
      minY: -2,
      minZ: 4,
      maxX: 10,
      maxY: 20,
      maxZ: 30,
    });
  });

  it('unions, expands, intersects, and checks containment immutably', () => {
    const a = { minX: 0, minY: 0, minZ: 0, maxX: 10, maxY: 10, maxZ: 10 };
    expect(expandAABB3(a, 2)).toEqual({ minX: -2, minY: -2, minZ: -2, maxX: 12, maxY: 12, maxZ: 12 });
    expect(a).toEqual({ minX: 0, minY: 0, minZ: 0, maxX: 10, maxY: 10, maxZ: 10 });
    expect(unionAABB3(a, { minX: 8, minY: -5, minZ: 7, maxX: 20, maxY: 5, maxZ: 30 })).toEqual({
      minX: 0,
      minY: -5,
      minZ: 0,
      maxX: 20,
      maxY: 10,
      maxZ: 30,
    });
    expect(aabb3Intersects(a, { minX: 10, minY: 10, minZ: 10, maxX: 12, maxY: 12, maxZ: 12 })).toBe(true);
    expect(aabb3ContainsPoint(a, { x: 5, y: 5, z: 5 })).toBe(true);
    expect(aabb3ContainsPoint(a, { x: 11, y: 5, z: 5 })).toBe(false);
  });

  it('constructs bounds for points, segments, and spheres', () => {
    expect(aabb3ForPoints([{ x: 1, y: 2, z: 3 }, { x: -1, y: 6, z: 0 }])).toEqual({
      minX: -1,
      minY: 2,
      minZ: 0,
      maxX: 1,
      maxY: 6,
      maxZ: 3,
    });
    expect(aabb3ForSegment({ a: { x: 10, y: 20, z: 30 }, b: { x: 0, y: 5, z: 2 } }, 2)).toEqual({
      minX: -2,
      minY: 3,
      minZ: 0,
      maxX: 12,
      maxY: 22,
      maxZ: 32,
    });
    expect(aabb3ForSphere({ type: 'sphere', center: { x: 5, y: 6, z: 7 }, radius: 3 })).toEqual({
      minX: 2,
      minY: 3,
      minZ: 4,
      maxX: 8,
      maxY: 9,
      maxZ: 10,
    });
  });

  it('computes center and size', () => {
    const aabb = { minX: -1, minY: -2, minZ: -3, maxX: 9, maxY: 8, maxZ: 7 };
    expect(aabb3Center(aabb)).toEqual({ x: 4, y: 3, z: 2 });
    expect(aabb3Size(aabb)).toEqual({ x: 10, y: 10, z: 10 });
  });
});
