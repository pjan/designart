import { HALF_PI } from './constants.ts';
import { clamp01 } from './range.ts';
import type { MathCurveKind, MathCurveSample } from './types.ts';

export function linear(t: number): number {
  return clamp01(t);
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge0 === edge1) return x < edge0 ? 0 : 1;
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export function smootherstep(edge0: number, edge1: number, x: number): number {
  if (edge0 === edge1) return x < edge0 ? 0 : 1;
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * t * (t * (t * 6 - 15) + 10);
}

/**
 * Compact monotonic power curve for algorithm controls.
 * This is not a Penner-standard easing name.
 */
export function easeByPower(t: number, power: number): number {
  return Math.pow(clamp01(t), Math.max(0, power));
}

export function easeInSine(t: number): number {
  const x = clamp01(t);
  if (x === 0) return 0;
  if (x === 1) return 1;
  return 1 - Math.cos(x * HALF_PI);
}

export function easeOutSine(t: number): number {
  const x = clamp01(t);
  if (x === 0) return 0;
  if (x === 1) return 1;
  return Math.sin(x * HALF_PI);
}

export function easeInOutSine(t: number): number {
  const x = clamp01(t);
  if (x === 0) return 0;
  if (x === 1) return 1;
  return -(Math.cos(Math.PI * x) - 1) / 2;
}

export function easeInQuad(t: number): number {
  const x = clamp01(t);
  return x * x;
}

export function easeOutQuad(t: number): number {
  const x = clamp01(t);
  return 1 - (1 - x) * (1 - x);
}

export function easeInOutQuad(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
}

export function easeInCubic(t: number): number {
  const x = clamp01(t);
  return x * x * x;
}

export function easeOutCubic(t: number): number {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

export function easeInOutCubic(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function easeInExpo(t: number): number {
  const x = clamp01(t);
  return x === 0 ? 0 : Math.pow(2, 10 * x - 10);
}

export function easeOutExpo(t: number): number {
  const x = clamp01(t);
  return x === 1 ? 1 : 1 - Math.pow(2, -10 * x);
}

export function easeInOutExpo(t: number): number {
  const x = clamp01(t);
  if (x === 0) return 0;
  if (x === 1) return 1;
  return x < 0.5
    ? Math.pow(2, 20 * x - 10) / 2
    : (2 - Math.pow(2, -20 * x + 10)) / 2;
}

export function easeInCirc(t: number): number {
  const x = clamp01(t);
  return 1 - Math.sqrt(1 - x * x);
}

export function easeOutCirc(t: number): number {
  const x = clamp01(t);
  return Math.sqrt(1 - Math.pow(x - 1, 2));
}

export function easeInOutCirc(t: number): number {
  const x = clamp01(t);
  return x < 0.5
    ? (1 - Math.sqrt(1 - Math.pow(2 * x, 2))) / 2
    : (Math.sqrt(1 - Math.pow(-2 * x + 2, 2)) + 1) / 2;
}

export function sampleMathCurve(
  kind: MathCurveKind,
  count: number,
  options: { readonly power?: number } = {},
): readonly MathCurveSample[] {
  const n = Math.max(1, Math.floor(count));
  if (n === 1) return [{ t: 0, value: evaluateMathCurve(kind, 0, options) }];
  return Array.from({ length: n }, (_, index) => {
    const t = index / (n - 1);
    return { t, value: evaluateMathCurve(kind, t, options) };
  });
}

function evaluateMathCurve(
  kind: MathCurveKind,
  t: number,
  options: { readonly power?: number } = {},
): number {
  switch (kind) {
    case 'linear':
      return linear(t);
    case 'smoothstep':
      return smoothstep(0, 1, t);
    case 'smootherstep':
      return smootherstep(0, 1, t);
    case 'easeByPower':
      return easeByPower(t, options.power ?? 2);
    case 'easeInSine':
      return easeInSine(t);
    case 'easeOutSine':
      return easeOutSine(t);
    case 'easeInOutSine':
      return easeInOutSine(t);
    case 'easeInQuad':
      return easeInQuad(t);
    case 'easeOutQuad':
      return easeOutQuad(t);
    case 'easeInOutQuad':
      return easeInOutQuad(t);
    case 'easeInCubic':
      return easeInCubic(t);
    case 'easeOutCubic':
      return easeOutCubic(t);
    case 'easeInOutCubic':
      return easeInOutCubic(t);
    case 'easeInExpo':
      return easeInExpo(t);
    case 'easeOutExpo':
      return easeOutExpo(t);
    case 'easeInOutExpo':
      return easeInOutExpo(t);
    case 'easeInCirc':
      return easeInCirc(t);
    case 'easeOutCirc':
      return easeOutCirc(t);
    case 'easeInOutCirc':
      return easeInOutCirc(t);
  }
}
