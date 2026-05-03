import { normalizeAABB3 } from './bounds3.ts';
import type { AABB3, Line3, Plane3, Ray3, Segment3, Sphere3, Vec3 } from './types.ts';
import { plane3SignedDistance } from './plane3.ts';
import { vec3Add, vec3Dot, vec3Scale, vec3Sub } from './vec3.ts';

const EPSILON = 1e-9;

export interface RayShape3Intersection {
  readonly kind: 'none' | 'tangent' | 'intersect';
  readonly points: readonly Vec3[];
  readonly t: readonly number[];
}

function pointAt(origin: Vec3, direction: Vec3, t: number): Vec3 {
  return vec3Add(origin, vec3Scale(direction, t));
}

function result(entries: Array<{ point: Vec3; t: number }>): RayShape3Intersection {
  const unique = entries
    .sort((a, b) => a.t - b.t)
    .filter((entry, index, all) => {
      const previous = all[index - 1];
      return index === 0 || !previous || Math.abs(entry.t - previous.t) > EPSILON;
    });
  return {
    kind: unique.length === 0 ? 'none' : unique.length === 1 ? 'tangent' : 'intersect',
    points: unique.map((entry) => entry.point),
    t: unique.map((entry) => entry.t),
  };
}

function planeEntry(origin: Vec3, direction: Vec3, plane: Plane3): { point: Vec3; t: number } | null {
  const denom = vec3Dot(plane.normal, direction);
  if (Math.abs(denom) <= EPSILON) return null;
  const t = -plane3SignedDistance(plane, origin) / denom;
  return { point: pointAt(origin, direction, t), t };
}

export function rayPlaneIntersection(ray: Ray3, plane: Plane3): RayShape3Intersection {
  const entry = planeEntry(ray.origin, ray.direction, plane);
  return result(entry && entry.t >= -EPSILON ? [entry] : []);
}

export function linePlaneIntersection(line: Line3, plane: Plane3): RayShape3Intersection {
  const direction = vec3Sub(line.b, line.a);
  const entry = planeEntry(line.a, direction, plane);
  return result(entry ? [entry] : []);
}

export function segmentPlaneIntersection(segment: Segment3, plane: Plane3): RayShape3Intersection {
  const direction = vec3Sub(segment.b, segment.a);
  const entry = planeEntry(segment.a, direction, plane);
  return result(entry && entry.t >= -EPSILON && entry.t <= 1 + EPSILON ? [entry] : []);
}

function lineSphereEntries(origin: Vec3, direction: Vec3, sphere: Sphere3): Array<{ point: Vec3; t: number }> {
  const a = vec3Dot(direction, direction);
  if (a <= EPSILON) return [];
  const offset = vec3Sub(origin, sphere.center);
  const b = 2 * vec3Dot(offset, direction);
  const c = vec3Dot(offset, offset) - sphere.radius * sphere.radius;
  const discriminant = b * b - 4 * a * c;
  if (discriminant < -EPSILON) return [];
  if (Math.abs(discriminant) <= EPSILON) {
    const t = -b / (2 * a);
    return [{ point: pointAt(origin, direction, t), t }];
  }
  const root = Math.sqrt(discriminant);
  const t1 = (-b - root) / (2 * a);
  const t2 = (-b + root) / (2 * a);
  return [
    { point: pointAt(origin, direction, t1), t: t1 },
    { point: pointAt(origin, direction, t2), t: t2 },
  ];
}

export function raySphereIntersection(ray: Ray3, sphere: Sphere3): RayShape3Intersection {
  return result(lineSphereEntries(ray.origin, ray.direction, sphere).filter((entry) => entry.t >= -EPSILON));
}

export function lineSphereIntersection(line: Line3, sphere: Sphere3): RayShape3Intersection {
  return result(lineSphereEntries(line.a, vec3Sub(line.b, line.a), sphere));
}

export function segmentSphereIntersection(segment: Segment3, sphere: Sphere3): RayShape3Intersection {
  return result(lineSphereEntries(segment.a, vec3Sub(segment.b, segment.a), sphere).filter((entry) =>
    entry.t >= -EPSILON && entry.t <= 1 + EPSILON,
  ));
}

export function rayAABB3Intersection(ray: Ray3, aabb: AABB3): RayShape3Intersection {
  const box = normalizeAABB3(aabb);
  if (Math.abs(ray.direction.x) <= EPSILON && Math.abs(ray.direction.y) <= EPSILON && Math.abs(ray.direction.z) <= EPSILON) {
    return result([]);
  }

  let tMin = -Infinity;
  let tMax = Infinity;

  const axes = [
    ['x', box.minX, box.maxX] as const,
    ['y', box.minY, box.maxY] as const,
    ['z', box.minZ, box.maxZ] as const,
  ];

  for (const [axis, min, max] of axes) {
    const origin = ray.origin[axis];
    const direction = ray.direction[axis];
    if (Math.abs(direction) <= EPSILON) {
      if (origin < min - EPSILON || origin > max + EPSILON) return result([]);
      continue;
    }
    const t1 = (min - origin) / direction;
    const t2 = (max - origin) / direction;
    tMin = Math.max(tMin, Math.min(t1, t2));
    tMax = Math.min(tMax, Math.max(t1, t2));
  }

  if (tMax < tMin - EPSILON || tMax < -EPSILON) return result([]);
  const entries = [];
  if (tMin >= -EPSILON) entries.push({ point: pointAt(ray.origin, ray.direction, Math.max(0, tMin)), t: Math.max(0, tMin) });
  if (tMax >= -EPSILON) entries.push({ point: pointAt(ray.origin, ray.direction, Math.max(0, tMax)), t: Math.max(0, tMax) });
  return result(entries);
}
