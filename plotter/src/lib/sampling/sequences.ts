import type { Vec2 } from '$lib/geometry';
import type { BoundsOptions, CountOptions, SamplingRuntime } from './types.ts';
import { fraction } from './types.ts';

const PLASTIC_CONSTANT = 1.324717957244746;
const R2_ALPHA_1 = 1 / PLASTIC_CONSTANT;
const R2_ALPHA_2 = 1 / (PLASTIC_CONSTANT * PLASTIC_CONSTANT);
const ROBERTS_BETA_1 = 3 / 2;
const ROBERTS_BETA_2 = 4 / 3;
const ROBERTS_DELTA_0 = 0.76;

export function halton(index: number, base: number): number {
  if (!Number.isFinite(index) || index < 0) throw new Error('index must be a non-negative finite number');
  if (!Number.isInteger(base) || base <= 1) throw new Error('base must be an integer greater than 1');
  let factor = 1;
  let result = 0;
  let current = Math.floor(index);
  while (current > 0) {
    factor /= base;
    result += factor * (current % base);
    current = Math.floor(current / base);
  }
  return result;
}

function remapUnitToBounds(point: Vec2, options: BoundsOptions): Vec2 {
  return {
    x: options.bounds.x + fraction(point.x) * options.bounds.width,
    y: options.bounds.y + fraction(point.y) * options.bounds.height,
  };
}

export function haltonPoints(
  options: BoundsOptions & CountOptions & { bases?: readonly [number, number]; offset?: Vec2 },
  runtime?: Partial<SamplingRuntime>,
): Vec2[] {
  const bases = options.bases ?? [2, 3];
  const offset = options.offset ?? {
    x: runtime?.rng?.next() ?? 0,
    y: runtime?.rng?.next() ?? 0,
  };
  const points: Vec2[] = [];
  for (let index = 1; index <= options.count; index++) {
    points.push(remapUnitToBounds({
      x: halton(index, bases[0]) + offset.x,
      y: halton(index, bases[1]) + offset.y,
    }, options));
  }
  return points;
}

export function r2Point(index: number): Vec2 {
  if (!Number.isFinite(index) || index < 0) throw new Error('index must be a non-negative finite number');
  const n = Math.floor(index);
  return {
    x: fraction(n * R2_ALPHA_1),
    y: fraction(n * R2_ALPHA_2),
  };
}

export function r2Points(options: BoundsOptions & CountOptions & {
  startIndex?: number;
  offset?: Vec2;
}): Vec2[] {
  const startIndex = options.startIndex ?? 1;
  const offset = options.offset ?? { x: 0, y: 0 };
  const points: Vec2[] = [];
  for (let i = 0; i < options.count; i++) {
    const point = r2Point(startIndex + i);
    points.push(remapUnitToBounds({ x: point.x + offset.x, y: point.y + offset.y }, options));
  }
  return points;
}

function boundedPowFraction(base: number, exponent: number): number {
  if (exponent < 512) return fraction(base ** exponent);
  let value = 1;
  for (let index = 0; index < exponent; index++) {
    value = fraction(value * base);
  }
  return value;
}

export function jitteredR2Points(options: BoundsOptions & CountOptions & {
  startIndex?: number;
  offset?: Vec2;
  jitterScale?: number;
  initialIndex?: number;
}): Vec2[] {
  const startIndex = options.startIndex ?? 1;
  const initialIndex = options.initialIndex ?? 1;
  const jitterScale = options.jitterScale ?? 1;
  const offset = options.offset ?? { x: 0, y: 0 };
  const points: Vec2[] = [];
  for (let i = 0; i < options.count; i++) {
    const n = startIndex + i;
    const base = r2Point(n);
    const denom = Math.sqrt(Math.max(1, n - initialIndex));
    const amplitude = jitterScale * ROBERTS_DELTA_0 * Math.sqrt(Math.PI) / (4 * denom);
    points.push(remapUnitToBounds({
      x: base.x + offset.x + amplitude * boundedPowFraction(ROBERTS_BETA_1, n),
      y: base.y + offset.y + amplitude * boundedPowFraction(ROBERTS_BETA_2, n),
    }, options));
  }
  return points;
}

