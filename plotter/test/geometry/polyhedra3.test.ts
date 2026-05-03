import { describe, expect, it } from 'vitest';
import {
  octahedronPlanes3,
  orientedBoxPlanes3,
  pointInConvexPlanes3,
  regularBipyramidPlanes3,
  regularPrismPlanes3,
  tetrahedronPlanes3,
} from '../../src/lib/geometry';

describe('geometry 3D polyhedra plane constructors', () => {
  it('builds inward-facing oriented box planes', () => {
    const planes = orientedBoxPlanes3({
      center: { x: 0, y: 0, z: 0 },
      width: 4,
      height: 6,
      depth: 8,
      normal: { x: 0, y: 1, z: 0 },
    });
    expect(planes).toHaveLength(6);
    expect(pointInConvexPlanes3({ x: 0, y: 0, z: 0 }, planes)).toBe(true);
    expect(pointInConvexPlanes3({ x: 0, y: 4, z: 0 }, planes)).toBe(false);
  });

  it('builds inward-facing regular prism planes', () => {
    const planes = regularPrismPlanes3({
      center: { x: 0, y: 0, z: 0 },
      radius: 3,
      halfHeight: 5,
      sideCount: 6,
      axis: { x: 0, y: 1, z: 0 },
    });
    expect(planes).toHaveLength(8);
    expect(pointInConvexPlanes3({ x: 0, y: 0, z: 0 }, planes)).toBe(true);
    expect(pointInConvexPlanes3({ x: 0, y: 6, z: 0 }, planes)).toBe(false);
  });

  it('builds tetrahedron and octahedron plane sets', () => {
    const tetra = tetrahedronPlanes3({
      center: { x: 0, y: 0, z: 0 },
      radius: 5,
      normal: { x: 0, y: 1, z: 0 },
    });
    const octahedron = octahedronPlanes3({
      center: { x: 0, y: 0, z: 0 },
      radius: 5,
      normal: { x: 0, y: 1, z: 0 },
    });

    expect(tetra).toHaveLength(4);
    expect(octahedron).toHaveLength(6);
    expect(pointInConvexPlanes3({ x: 0, y: 0, z: 0 }, tetra)).toBe(true);
    expect(pointInConvexPlanes3({ x: 0, y: 0, z: 0 }, octahedron)).toBe(true);
  });

  it('builds inward-facing regular bipyramid planes', () => {
    const planes = regularBipyramidPlanes3({
      center: { x: 0, y: 0, z: 0 },
      radius: 4,
      topHeight: 6,
      bottomHeight: 3,
      sideCount: 6,
      axis: { x: 0, y: 1, z: 0 },
    });

    expect(planes).toHaveLength(12);
    expect(pointInConvexPlanes3({ x: 0, y: 0, z: 0 }, planes)).toBe(true);
    expect(pointInConvexPlanes3({ x: 0, y: 6.5, z: 0 }, planes)).toBe(false);
    expect(pointInConvexPlanes3({ x: 0, y: -3.5, z: 0 }, planes)).toBe(false);
    expect(pointInConvexPlanes3({ x: 4.5, y: 0, z: 0 }, planes)).toBe(false);
  });
});
