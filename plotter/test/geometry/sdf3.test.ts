import { describe, expect, it } from 'vitest';
import { sdfAABB3, sdfBox3, sdfConvexPlanes3, sdfForShape3, sdfPlane3, sdfSphere3 } from '../../src/lib/geometry';

describe('geometry 3D SDF helpers', () => {
  it('computes sphere signed distance', () => {
    const sdf = sdfSphere3({ type: 'sphere', center: { x: 1, y: 2, z: 3 }, radius: 5 });
    expect(sdf(1, 2, 3)).toBeCloseTo(-5);
    expect(sdf(6, 2, 3)).toBeCloseTo(0);
    expect(sdf(8, 2, 3)).toBeCloseTo(2);
  });

  it('computes AABB and centered box signed distance', () => {
    const aabb = sdfAABB3({ minX: -1, minY: -2, minZ: -3, maxX: 1, maxY: 2, maxZ: 3 });
    expect(aabb(0, 0, 0)).toBeCloseTo(-1);
    expect(aabb(1, 0, 0)).toBeCloseTo(0);
    expect(aabb(3, 0, 0)).toBeCloseTo(2);

    const box = sdfBox3({ type: 'box3', center: { x: 0, y: 0, z: 0 }, size: { x: 2, y: 4, z: 6 } });
    expect(box(0, 0, 0)).toBeCloseTo(-1);
    expect(box(3, 0, 0)).toBeCloseTo(2);
  });

  it('computes plane and convex plane signed distance', () => {
    const plane = sdfPlane3({ point: { x: 0, y: 0, z: 2 }, normal: { x: 0, y: 0, z: 1 } });
    expect(plane(0, 0, 5)).toBeCloseTo(3);
    expect(plane(0, 0, -1)).toBeCloseTo(-3);

    const cube = sdfConvexPlanes3({
      type: 'convexPolyhedron3',
      planes: [
        { point: { x: -1, y: 0, z: 0 }, normal: { x: 1, y: 0, z: 0 } },
        { point: { x: 1, y: 0, z: 0 }, normal: { x: -1, y: 0, z: 0 } },
        { point: { x: 0, y: -1, z: 0 }, normal: { x: 0, y: 1, z: 0 } },
        { point: { x: 0, y: 1, z: 0 }, normal: { x: 0, y: -1, z: 0 } },
        { point: { x: 0, y: 0, z: -1 }, normal: { x: 0, y: 0, z: 1 } },
        { point: { x: 0, y: 0, z: 1 }, normal: { x: 0, y: 0, z: -1 } },
      ],
    });
    expect(cube(0, 0, 0)).toBeCloseTo(-1);
    expect(cube(2, 0, 0)).toBeCloseTo(1);
  });

  it('dispatches SDFs by 3D shape type', () => {
    expect(sdfForShape3({ type: 'sphere', center: { x: 0, y: 0, z: 0 }, radius: 10 })(10, 0, 0)).toBeCloseTo(0);
    expect(sdfForShape3({ type: 'box3', center: { x: 0, y: 0, z: 0 }, size: { x: 2, y: 4, z: 6 } })(1, 0, 0)).toBeCloseTo(0);
    expect(sdfForShape3({ type: 'convexPolyhedron3', planes: [] })(0, 0, 0)).toBe(0);
  });
});
