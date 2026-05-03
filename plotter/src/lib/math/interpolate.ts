import { clamp } from './range.ts';

export function lerp(a: number, b: number, t: number): number {
  return a * (1 - t) + b * t;
}

export function inverseLerp(a: number, b: number, value: number): number {
  if (a === b) return 0;
  return (value - a) / (b - a);
}

export const unlerp = inverseLerp;

export function mapRange(
  value: number,
  inMin: number,
  inMax: number,
  outMin: number,
  outMax: number,
): number {
  if (inMin === inMax) return outMin;
  return lerp(outMin, outMax, inverseLerp(inMin, inMax, value));
}

export const remap = mapRange;

export function mapRangeClamped(
  value: number,
  inMin: number,
  inMax: number,
  outMin: number,
  outMax: number,
): number {
  return clamp(mapRange(value, inMin, inMax, outMin, outMax), outMin, outMax);
}
