import { TAU } from './constants.ts';
import { lerp } from './interpolate.ts';
import { mod } from './range.ts';

export function radians(degrees: number): number {
  return degrees * Math.PI / 180;
}

export function degrees(radians: number): number {
  return radians * 180 / Math.PI;
}

export function normalizeAngle(angle: number): number {
  return mod(angle, TAU);
}

export function normalizeAngleSigned(angle: number): number {
  return mod(angle + Math.PI, TAU) - Math.PI;
}

export function angleDifference(a: number, b: number): number {
  const diff = normalizeAngleSigned(b - a);
  return diff <= -Math.PI ? Math.PI : diff;
}

export function angleDistance(a: number, b: number): number {
  return Math.abs(angleDifference(a, b));
}

export function lerpAngle(a: number, b: number, t: number): number {
  return normalizeAngle(lerp(normalizeAngle(a), normalizeAngle(a) + angleDifference(a, b), t));
}
