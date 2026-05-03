export function clamp(value: number, min: number, max: number): number {
  const lo = Math.min(min, max);
  const hi = Math.max(min, max);
  if (value < lo) return lo;
  if (value > hi) return hi;
  return value;
}

export function clamp01(value: number): number {
  return clamp(value, 0, 1);
}

export const saturate = clamp01;

export function clampInt(value: number, min: number, max: number): number {
  return Math.round(clamp(value, min, max));
}

export function clamp255(value: number): number {
  return clampInt(value, 0, 255);
}

export function fract(value: number): number {
  return value - Math.floor(value);
}

export function mod(value: number, divisor: number): number {
  if (divisor === 0) return Number.NaN;
  return ((value % divisor) + divisor) % divisor;
}

export function wrap(value: number, min: number, max: number): number {
  if (min === max) return min;
  const lo = Math.min(min, max);
  const hi = Math.max(min, max);
  return lo + mod(value - lo, hi - lo);
}

export function wrap01(value: number): number {
  return wrap(value, 0, 1);
}

export function step(edge: number, value: number): number {
  return value < edge ? 0 : 1;
}
