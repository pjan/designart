import type { Plane3, Vec3 } from './types.ts';
import { basis3FromNormal } from './basis3.ts';
import { plane3 } from './plane3.ts';
import {
  vec3Add,
  vec3Cross,
  vec3Dot,
  vec3Negate,
  vec3RotateAroundAxis,
  vec3Scale,
  vec3Sub,
} from './vec3.ts';

export interface OrientedBoxPlanes3Options {
  center: Vec3;
  width: number;
  height: number;
  depth: number;
  normal: Vec3;
}

export interface RegularPrismPlanes3Options {
  center: Vec3;
  radius: number;
  halfHeight: number;
  sideCount: number;
  axis: Vec3;
}

export interface RegularBipyramidPlanes3Options {
  center: Vec3;
  radius: number;
  topHeight: number;
  bottomHeight: number;
  sideCount: number;
  axis: Vec3;
}

export interface TetrahedronPlanes3Options {
  center: Vec3;
  radius: number;
  normal: Vec3;
}

export interface OctahedronPlanes3Options {
  center: Vec3;
  radius: number;
  normal: Vec3;
}

function translated(center: Vec3, direction: Vec3, distance: number): Vec3 {
  return vec3Add(center, vec3Scale(direction, distance));
}

function planeThroughPointsToward(a: Vec3, b: Vec3, c: Vec3, target: Vec3): Plane3 {
  const normal = vec3Cross(vec3Sub(b, a), vec3Sub(c, a));
  return plane3(a, vec3Dot(normal, vec3Sub(target, a)) >= 0 ? normal : vec3Negate(normal));
}

export function orientedBoxPlanes3(options: OrientedBoxPlanes3Options): Plane3[] {
  const basis = basis3FromNormal(options.normal);
  const right = basis.right;
  const heightAxis = basis.forward;
  const depthAxis = basis.up;
  return [
    plane3(translated(options.center, right, -0.5 * options.width), right),
    plane3(translated(options.center, right, 0.5 * options.width), vec3Negate(right)),
    plane3(translated(options.center, heightAxis, -0.5 * options.height), heightAxis),
    plane3(translated(options.center, heightAxis, 0.5 * options.height), vec3Negate(heightAxis)),
    plane3(translated(options.center, depthAxis, -0.5 * options.depth), depthAxis),
    plane3(translated(options.center, depthAxis, 0.5 * options.depth), vec3Negate(depthAxis)),
  ];
}

export function regularPrismPlanes3(options: RegularPrismPlanes3Options): Plane3[] {
  const sideCount = Math.max(3, Math.floor(options.sideCount));
  const basis = basis3FromNormal(options.axis);
  const axis = basis.forward;
  const right = basis.right;
  const planes = [
    plane3(translated(options.center, axis, options.halfHeight), vec3Negate(axis)),
    plane3(translated(options.center, axis, -options.halfHeight), axis),
  ];
  for (let side = 0; side < sideCount; side += 1) {
    const outward = vec3RotateAroundAxis(right, axis, (Math.PI * 2 * side) / sideCount);
    planes.push(plane3(translated(options.center, outward, options.radius), vec3Negate(outward)));
  }
  return planes;
}

export function regularBipyramidPlanes3(options: RegularBipyramidPlanes3Options): Plane3[] {
  const sideCount = Math.max(3, Math.floor(options.sideCount));
  const basis = basis3FromNormal(options.axis);
  const axis = basis.forward;
  const top = translated(options.center, axis, Math.max(0, options.topHeight));
  const bottom = translated(options.center, axis, -Math.max(0, options.bottomHeight));
  const ring = Array.from({ length: sideCount }, (_value, side) =>
    translated(
      options.center,
      vec3RotateAroundAxis(basis.right, axis, (Math.PI * 2 * side) / sideCount),
      options.radius,
    ),
  );
  const planes: Plane3[] = [];
  for (let side = 0; side < sideCount; side += 1) {
    const a = ring[side] ?? options.center;
    const b = ring[(side + 1) % sideCount] ?? options.center;
    planes.push(planeThroughPointsToward(top, a, b, options.center));
    planes.push(planeThroughPointsToward(bottom, b, a, options.center));
  }
  return planes;
}

export function tetrahedronPlanes3(options: TetrahedronPlanes3Options): Plane3[] {
  const basis = basis3FromNormal(options.normal);
  const axis = basis.forward;
  const sideA = vec3RotateAroundAxis(vec3Negate(axis), basis.right, (Math.PI * 2) / 3);
  const sideB = vec3RotateAroundAxis(sideA, axis, (Math.PI * 2) / 3);
  const sideC = vec3RotateAroundAxis(sideA, axis, (Math.PI * 4) / 3);
  return [
    plane3(translated(options.center, axis, -1.5 * options.radius), axis),
    plane3(translated(options.center, sideA, options.radius), vec3Negate(sideA)),
    plane3(translated(options.center, sideB, options.radius), vec3Negate(sideB)),
    plane3(translated(options.center, sideC, options.radius), vec3Negate(sideC)),
  ];
}

export function octahedronPlanes3(options: OctahedronPlanes3Options): Plane3[] {
  const basis = basis3FromNormal(options.normal);
  const axis = basis.forward;
  const upperA = vec3RotateAroundAxis(vec3Negate(axis), basis.right, (Math.PI * 2) / 3);
  const upperB = vec3RotateAroundAxis(upperA, axis, (Math.PI * 2) / 3);
  const upperC = vec3RotateAroundAxis(upperA, axis, (Math.PI * 4) / 3);
  const lowerA = vec3RotateAroundAxis(vec3Negate(axis), basis.right, Math.PI / 3);
  const lowerB = vec3RotateAroundAxis(lowerA, axis, (Math.PI * 2) / 3);
  const lowerC = vec3RotateAroundAxis(lowerA, axis, (Math.PI * 4) / 3);
  return [upperA, upperB, upperC, lowerA, lowerB, lowerC].map((normal) =>
    plane3(translated(options.center, normal, options.radius), vec3Negate(normal)),
  );
}
