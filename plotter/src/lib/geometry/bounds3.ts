import type { AABB3, Segment3, Shape3D, Sphere3, Vec3 } from './types.ts';

export function normalizeAABB3(aabb: AABB3): AABB3 {
  return {
    minX: Math.min(aabb.minX, aabb.maxX),
    minY: Math.min(aabb.minY, aabb.maxY),
    minZ: Math.min(aabb.minZ, aabb.maxZ),
    maxX: Math.max(aabb.minX, aabb.maxX),
    maxY: Math.max(aabb.minY, aabb.maxY),
    maxZ: Math.max(aabb.minZ, aabb.maxZ),
  };
}

export function expandAABB3(aabb: AABB3, padding: number): AABB3 {
  const normalized = normalizeAABB3(aabb);
  return {
    minX: normalized.minX - padding,
    minY: normalized.minY - padding,
    minZ: normalized.minZ - padding,
    maxX: normalized.maxX + padding,
    maxY: normalized.maxY + padding,
    maxZ: normalized.maxZ + padding,
  };
}

export function unionAABB3(a: AABB3, b: AABB3): AABB3 {
  const left = normalizeAABB3(a);
  const right = normalizeAABB3(b);
  return {
    minX: Math.min(left.minX, right.minX),
    minY: Math.min(left.minY, right.minY),
    minZ: Math.min(left.minZ, right.minZ),
    maxX: Math.max(left.maxX, right.maxX),
    maxY: Math.max(left.maxY, right.maxY),
    maxZ: Math.max(left.maxZ, right.maxZ),
  };
}

export function aabb3Intersects(a: AABB3, b: AABB3): boolean {
  const left = normalizeAABB3(a);
  const right = normalizeAABB3(b);
  return (
    left.minX <= right.maxX &&
    left.maxX >= right.minX &&
    left.minY <= right.maxY &&
    left.maxY >= right.minY &&
    left.minZ <= right.maxZ &&
    left.maxZ >= right.minZ
  );
}

export function aabb3ContainsPoint(aabb: AABB3, point: Vec3): boolean {
  const normalized = normalizeAABB3(aabb);
  return (
    point.x >= normalized.minX &&
    point.x <= normalized.maxX &&
    point.y >= normalized.minY &&
    point.y <= normalized.maxY &&
    point.z >= normalized.minZ &&
    point.z <= normalized.maxZ
  );
}

export function aabb3ForPoints(points: readonly Vec3[]): AABB3 {
  if (points.length === 0) return { minX: 0, minY: 0, minZ: 0, maxX: 0, maxY: 0, maxZ: 0 };
  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;
  for (const point of points) {
    minX = Math.min(minX, point.x);
    minY = Math.min(minY, point.y);
    minZ = Math.min(minZ, point.z);
    maxX = Math.max(maxX, point.x);
    maxY = Math.max(maxY, point.y);
    maxZ = Math.max(maxZ, point.z);
  }
  return { minX, minY, minZ, maxX, maxY, maxZ };
}

export function aabb3ForSegment(segment: Segment3, padding = 0): AABB3 {
  return {
    minX: Math.min(segment.a.x, segment.b.x) - padding,
    minY: Math.min(segment.a.y, segment.b.y) - padding,
    minZ: Math.min(segment.a.z, segment.b.z) - padding,
    maxX: Math.max(segment.a.x, segment.b.x) + padding,
    maxY: Math.max(segment.a.y, segment.b.y) + padding,
    maxZ: Math.max(segment.a.z, segment.b.z) + padding,
  };
}

export function aabb3ForSphere(sphere: Sphere3): AABB3 {
  return {
    minX: sphere.center.x - sphere.radius,
    minY: sphere.center.y - sphere.radius,
    minZ: sphere.center.z - sphere.radius,
    maxX: sphere.center.x + sphere.radius,
    maxY: sphere.center.y + sphere.radius,
    maxZ: sphere.center.z + sphere.radius,
  };
}

export function aabb3ForShape(shape: Shape3D): AABB3 {
  switch (shape.type) {
    case 'sphere':
      return aabb3ForSphere(shape);
    case 'box3':
      return {
        minX: shape.center.x - shape.size.x * 0.5,
        minY: shape.center.y - shape.size.y * 0.5,
        minZ: shape.center.z - shape.size.z * 0.5,
        maxX: shape.center.x + shape.size.x * 0.5,
        maxY: shape.center.y + shape.size.y * 0.5,
        maxZ: shape.center.z + shape.size.z * 0.5,
      };
    case 'convexPolyhedron3':
      return { minX: 0, minY: 0, minZ: 0, maxX: 0, maxY: 0, maxZ: 0 };
  }
}

export function aabb3Center(aabb: AABB3): Vec3 {
  const normalized = normalizeAABB3(aabb);
  return {
    x: (normalized.minX + normalized.maxX) * 0.5,
    y: (normalized.minY + normalized.maxY) * 0.5,
    z: (normalized.minZ + normalized.maxZ) * 0.5,
  };
}

export function aabb3Size(aabb: AABB3): Vec3 {
  const normalized = normalizeAABB3(aabb);
  return {
    x: normalized.maxX - normalized.minX,
    y: normalized.maxY - normalized.minY,
    z: normalized.maxZ - normalized.minZ,
  };
}
