import { clamp, lerp } from '$lib/math';
import type { Vec2 } from './types.ts';

export function vec2(x: number, y: number): Vec2 {
  return { x, y };
}

export function vec2Clone(v: Vec2): Vec2 {
  return { x: v.x, y: v.y };
}

export function vec2Add(a: Vec2, b: Vec2): Vec2 {
  return { x: a.x + b.x, y: a.y + b.y };
}

export function vec2Sub(a: Vec2, b: Vec2): Vec2 {
  return { x: a.x - b.x, y: a.y - b.y };
}

export function vec2Scale(v: Vec2, scale: number): Vec2 {
  return { x: v.x * scale, y: v.y * scale };
}

export function vec2Negate(v: Vec2): Vec2 {
  return { x: -v.x, y: -v.y };
}

export function vec2Lerp(a: Vec2, b: Vec2, t: number): Vec2 {
  return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) };
}

export function vec2LengthSq(v: Vec2): number {
  return v.x * v.x + v.y * v.y;
}

export function vec2Length(v: Vec2): number {
  return Math.hypot(v.x, v.y);
}

export function vec2DistSq(a: Vec2, b: Vec2): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
}

export function vec2Dist(a: Vec2, b: Vec2): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function vec2Dot(a: Vec2, b: Vec2): number {
  return a.x * b.x + a.y * b.y;
}

export function vec2Cross(a: Vec2, b: Vec2): number {
  return a.x * b.y - a.y * b.x;
}

export function vec2Angle(v: Vec2): number {
  return Math.atan2(v.y, v.x);
}

export function vec2FromAngle(angle: number, length = 1): Vec2 {
  return { x: Math.cos(angle) * length, y: Math.sin(angle) * length };
}

export function vec2AngleBetween(a: Vec2, b: Vec2): number {
  const lenA = vec2Length(a);
  const lenB = vec2Length(b);
  if (lenA === 0 || lenB === 0) return Number.NaN;
  return Math.acos(clamp(vec2Dot(a, b) / (lenA * lenB), -1, 1));
}

export function vec2Rotate(v: Vec2, angle: number, origin: Vec2 = { x: 0, y: 0 }): Vec2 {
  const x = v.x - origin.x;
  const y = v.y - origin.y;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return {
    x: origin.x + x * c - y * s,
    y: origin.y + x * s + y * c,
  };
}

export function vec2Normalize(v: Vec2): Vec2 {
  const length = vec2Length(v);
  if (length === 0) return { x: 0, y: 0 };
  return { x: v.x / length, y: v.y / length };
}

export function vec2Perpendicular(v: Vec2): Vec2 {
  return { x: -v.y, y: v.x };
}

export function vec2Project(a: Vec2, onto: Vec2): Vec2 {
  const denom = vec2Dot(onto, onto);
  if (denom === 0) return { x: 0, y: 0 };
  return vec2Scale(onto, vec2Dot(a, onto) / denom);
}

export function vec2Reflect(v: Vec2, normal: Vec2): Vec2 {
  const n = vec2Normalize(normal);
  if (vec2LengthSq(n) === 0) return vec2Clone(v);
  return vec2Sub(v, vec2Scale(n, 2 * vec2Dot(v, n)));
}

export function vec2Clamp(v: Vec2, min: Vec2, max: Vec2): Vec2 {
  return {
    x: clamp(v.x, min.x, max.x),
    y: clamp(v.y, min.y, max.y),
  };
}

export function vec2ClampLength(v: Vec2, maxLength: number): Vec2 {
  const effectiveMax = Math.max(0, maxLength);
  const length = vec2Length(v);
  if (length === 0) return { x: 0, y: 0 };
  if (length <= effectiveMax) return vec2Clone(v);
  return vec2Scale(v, effectiveMax / length);
}

export function vec2Equals(a: Vec2, b: Vec2, epsilon = Number.EPSILON): boolean {
  return Math.abs(a.x - b.x) <= epsilon && Math.abs(a.y - b.y) <= epsilon;
}
