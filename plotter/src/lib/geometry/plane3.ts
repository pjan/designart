import type { Plane3, Vec3 } from './types.ts';
import { vec3Add, vec3Dot, vec3Normalize, vec3Scale, vec3Sub } from './vec3.ts';

const DEFAULT_EPSILON = 1e-8;

export function plane3(point: Vec3, normal: Vec3): Plane3 {
  return {
    point: { ...point },
    normal: vec3Normalize(normal),
  };
}

export function plane3SignedDistance(plane: Plane3, point: Vec3): number {
  return vec3Dot(plane.normal, vec3Sub(point, plane.point));
}

export function plane3ProjectPoint(plane: Plane3, point: Vec3): Vec3 {
  return vec3Sub(point, vec3Scale(plane.normal, plane3SignedDistance(plane, point)));
}

export function plane3ContainsPoint(plane: Plane3, point: Vec3, epsilon = DEFAULT_EPSILON): boolean {
  return Math.abs(plane3SignedDistance(plane, point)) <= epsilon;
}

export function pointInHalfSpace3(point: Vec3, plane: Plane3, epsilon = DEFAULT_EPSILON): boolean {
  return plane3SignedDistance(plane, point) >= -epsilon;
}

export function pointInConvexPlanes3(point: Vec3, planes: readonly Plane3[], epsilon = DEFAULT_EPSILON): boolean {
  return planes.every((candidate) => pointInHalfSpace3(point, candidate, epsilon));
}

export function convexPlanesSignedDistance3(point: Vec3, planes: readonly Plane3[]): number {
  if (planes.length === 0) return 0;
  let minInsideDistance = Infinity;
  for (const candidate of planes) {
    minInsideDistance = Math.min(minInsideDistance, plane3SignedDistance(candidate, point));
  }
  return -minInsideDistance;
}

export function orientPlanesTowardPoint3(planes: readonly Plane3[], target: Vec3): Plane3[] {
  return planes.map((candidate) => plane3(candidate.point, vec3Sub(target, candidate.point)));
}

export function offsetPlane3(plane: Plane3, distance: number): Plane3 {
  return {
    point: vec3Add(plane.point, vec3Scale(plane.normal, distance)),
    normal: { ...plane.normal },
  };
}
