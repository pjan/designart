import { clamp, lerp } from '$lib/math';
import type { Vec3 } from './types.ts';

export function vec3(x: number, y: number, z: number): Vec3 {
  return { x, y, z };
}

export function vec3Clone(v: Vec3): Vec3 {
  return { x: v.x, y: v.y, z: v.z };
}

export function vec3Add(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}

export function vec3Sub(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

export function vec3Scale(v: Vec3, scale: number): Vec3 {
  return { x: v.x * scale, y: v.y * scale, z: v.z * scale };
}

export function vec3Negate(v: Vec3): Vec3 {
  return { x: -v.x, y: -v.y, z: -v.z };
}

export function vec3Lerp(a: Vec3, b: Vec3, t: number): Vec3 {
  return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), z: lerp(a.z, b.z, t) };
}

export function vec3LengthSq(v: Vec3): number {
  return v.x * v.x + v.y * v.y + v.z * v.z;
}

export function vec3Length(v: Vec3): number {
  return Math.hypot(v.x, v.y, v.z);
}

export function vec3DistSq(a: Vec3, b: Vec3): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = a.z - b.z;
  return dx * dx + dy * dy + dz * dz;
}

export function vec3Dist(a: Vec3, b: Vec3): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

export function vec3Dot(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

export function vec3Cross(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

export function vec3Normalize(v: Vec3): Vec3 {
  const length = vec3Length(v);
  if (length === 0) return { x: 0, y: 0, z: 0 };
  return vec3Scale(v, 1 / length);
}

export function vec3SetLength(v: Vec3, length: number): Vec3 {
  const current = vec3Length(v);
  if (current === 0) return { x: 0, y: 0, z: 0 };
  return vec3Scale(v, length / current);
}

export function vec3ClampLength(v: Vec3, maxLength: number): Vec3 {
  const effectiveMax = Math.max(0, maxLength);
  const length = vec3Length(v);
  if (length === 0) return { x: 0, y: 0, z: 0 };
  if (length <= effectiveMax) return vec3Clone(v);
  return vec3Scale(v, effectiveMax / length);
}

export function vec3Project(a: Vec3, onto: Vec3): Vec3 {
  const denom = vec3Dot(onto, onto);
  if (denom === 0) return { x: 0, y: 0, z: 0 };
  return vec3Scale(onto, vec3Dot(a, onto) / denom);
}

export function vec3Reject(a: Vec3, from: Vec3): Vec3 {
  return vec3Sub(a, vec3Project(a, from));
}

export function vec3Reflect(v: Vec3, normal: Vec3): Vec3 {
  const n = vec3Normalize(normal);
  if (vec3LengthSq(n) === 0) return vec3Clone(v);
  return vec3Sub(v, vec3Scale(n, 2 * vec3Dot(v, n)));
}

export function vec3AngleBetween(a: Vec3, b: Vec3): number {
  const lenA = vec3Length(a);
  const lenB = vec3Length(b);
  if (lenA === 0 || lenB === 0) return Number.NaN;
  return Math.acos(clamp(vec3Dot(a, b) / (lenA * lenB), -1, 1));
}

export function vec3RotateAroundAxis(v: Vec3, axisInput: Vec3, angle: number): Vec3 {
  const axis = vec3Normalize(axisInput);
  if (vec3LengthSq(axis) === 0) return vec3Clone(v);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return vec3Add(
    vec3Scale(v, cos),
    vec3Add(vec3Scale(vec3Cross(axis, v), sin), vec3Scale(axis, vec3Dot(axis, v) * (1 - cos))),
  );
}

export function vec3Equals(a: Vec3, b: Vec3, epsilon = Number.EPSILON): boolean {
  return Math.abs(a.x - b.x) <= epsilon && Math.abs(a.y - b.y) <= epsilon && Math.abs(a.z - b.z) <= epsilon;
}
