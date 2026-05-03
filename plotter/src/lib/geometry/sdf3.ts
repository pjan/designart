import type { AABB3, Box3, ConvexPolyhedron3, Plane3, Shape3D, Sphere3 } from './types.ts';
import { normalizeAABB3 } from './bounds3.ts';
import { plane3SignedDistance } from './plane3.ts';
import { vec3Dist } from './vec3.ts';

export type SignedDistanceFn3 = (x: number, y: number, z: number) => number;

export function sdfSphere3(sphere: Sphere3): SignedDistanceFn3 {
  return (x, y, z) => vec3Dist({ x, y, z }, sphere.center) - sphere.radius;
}

export function sdfAABB3(aabb: AABB3): SignedDistanceFn3 {
  const box = normalizeAABB3(aabb);
  const cx = (box.minX + box.maxX) * 0.5;
  const cy = (box.minY + box.maxY) * 0.5;
  const cz = (box.minZ + box.maxZ) * 0.5;
  const hx = (box.maxX - box.minX) * 0.5;
  const hy = (box.maxY - box.minY) * 0.5;
  const hz = (box.maxZ - box.minZ) * 0.5;
  return (x, y, z) => {
    const qx = Math.abs(x - cx) - hx;
    const qy = Math.abs(y - cy) - hy;
    const qz = Math.abs(z - cz) - hz;
    const outside = Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0));
    const inside = Math.min(Math.max(qx, qy, qz), 0);
    return outside + inside;
  };
}

export function sdfBox3(box: Box3): SignedDistanceFn3 {
  return sdfAABB3({
    minX: box.center.x - box.size.x * 0.5,
    minY: box.center.y - box.size.y * 0.5,
    minZ: box.center.z - box.size.z * 0.5,
    maxX: box.center.x + box.size.x * 0.5,
    maxY: box.center.y + box.size.y * 0.5,
    maxZ: box.center.z + box.size.z * 0.5,
  });
}

export function sdfPlane3(plane: Plane3): SignedDistanceFn3 {
  return (x, y, z) => plane3SignedDistance(plane, { x, y, z });
}

export function sdfConvexPlanes3(polyhedron: ConvexPolyhedron3): SignedDistanceFn3 {
  return (x, y, z) => {
    if (polyhedron.planes.length === 0) return 0;
    let maxOutsideDistance = -Infinity;
    for (const plane of polyhedron.planes) {
      maxOutsideDistance = Math.max(maxOutsideDistance, -plane3SignedDistance(plane, { x, y, z }));
    }
    return maxOutsideDistance;
  };
}

export function sdfForShape3(shape: Shape3D): SignedDistanceFn3 {
  switch (shape.type) {
    case 'sphere':
      return sdfSphere3(shape);
    case 'box3':
      return sdfBox3(shape);
    case 'convexPolyhedron3':
      return sdfConvexPlanes3(shape);
  }
}
