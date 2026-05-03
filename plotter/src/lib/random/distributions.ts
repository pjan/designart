import type { RandomStream, WeightedEntry } from './types.ts';

export interface RangeDistributionOptions {
  readonly min?: number;
  readonly max?: number;
}

export interface NormalDistributionOptions {
  readonly mean?: number;
  readonly stdDev?: number;
}

export interface TriangularDistributionOptions {
  readonly min?: number;
  readonly max?: number;
  readonly mode?: number;
}

export interface PowerDistributionOptions extends RangeDistributionOptions {
  readonly exponent: number;
}

export interface ExponentialDistributionOptions {
  readonly lambda: number;
}

export interface LogNormalDistributionOptions {
  readonly mean?: number;
  readonly stdDev?: number;
}

export function weightedChoice<T>(
  rng: RandomStream,
  entries: readonly WeightedEntry<T>[],
): T {
  return rng.weighted(entries);
}

export function categorical<T>(
  rng: RandomStream,
  entries: readonly WeightedEntry<T>[],
): T {
  return weightedChoice(rng, entries);
}

export function weightedIndex(
  rng: RandomStream,
  weights: readonly number[],
): number {
  if (weights.length === 0) {
    throw new Error('weightedIndex() requires at least one weight');
  }
  return rng.weighted(weights.map((weight, index) => ({ value: index, weight })));
}

export function shuffle<T>(rng: RandomStream, values: readonly T[]): T[] {
  return rng.shuffle(values);
}

export function sampleWithoutReplacement<T>(
  rng: RandomStream,
  values: readonly T[],
  count: number,
): T[] {
  assertFinite(count, 'count');
  const resolvedCount = Math.floor(count);
  if (resolvedCount < 0) {
    throw new Error('count must be greater than or equal to 0');
  }
  if (resolvedCount > values.length) {
    throw new Error('count must be less than or equal to values.length');
  }
  return rng.shuffle(values).slice(0, resolvedCount);
}

export function normal(
  rng: RandomStream,
  options: NormalDistributionOptions = {},
): number {
  const mean = options.mean ?? 0;
  const stdDev = options.stdDev ?? 1;
  assertFinite(mean, 'mean');
  assertNonNegativeFinite(stdDev, 'stdDev');
  return rng.gaussian(mean, stdDev);
}

export function logNormal(
  rng: RandomStream,
  options: LogNormalDistributionOptions = {},
): number {
  return Math.exp(normal(rng, options));
}

export function triangular(
  rng: RandomStream,
  options: TriangularDistributionOptions = {},
): number {
  const min = options.min ?? 0;
  const max = options.max ?? 1;
  const mode = options.mode ?? (min + max) * 0.5;
  assertRange(min, max);
  assertFinite(mode, 'mode');
  if (mode < min || mode > max) {
    throw new Error('mode must be in [min, max]');
  }
  if (max === min) return min;

  const u = rng.next();
  const c = (mode - min) / (max - min);
  if (u < c) {
    return min + Math.sqrt(u * (max - min) * (mode - min));
  }
  return max - Math.sqrt((1 - u) * (max - min) * (max - mode));
}

export function power(
  rng: RandomStream,
  options: PowerDistributionOptions,
): number {
  const min = options.min ?? 0;
  const max = options.max ?? 1;
  assertRange(min, max);
  assertPositiveFinite(options.exponent, 'exponent');
  if (max === min) return min;
  return min + (max - min) * Math.pow(rng.next(), options.exponent);
}

export function exponential(
  rng: RandomStream,
  options: ExponentialDistributionOptions,
): number {
  assertPositiveFinite(options.lambda, 'lambda');
  return -Math.log1p(-rng.next()) / options.lambda;
}

function assertRange(min: number, max: number): void {
  assertFinite(min, 'min');
  assertFinite(max, 'max');
  if (max < min) {
    throw new Error('max must be greater than or equal to min');
  }
}

function assertFinite(value: number, name: string): void {
  if (!Number.isFinite(value)) {
    throw new Error(`${name} must be finite`);
  }
}

function assertNonNegativeFinite(value: number, name: string): void {
  assertFinite(value, name);
  if (value < 0) {
    throw new Error(`${name} must be greater than or equal to 0`);
  }
}

function assertPositiveFinite(value: number, name: string): void {
  assertFinite(value, name);
  if (value <= 0) {
    throw new Error(`${name} must be greater than 0`);
  }
}
