import type { ScalarField } from '$lib/scalarfield';
import type {
  AttemptsOptions,
  BoundsOptions,
  CountOptions,
  SamplingResult,
  SamplingRuntime,
} from './types.ts';
import { clamp01 } from './types.ts';
import { randomPointInRect } from './rect.ts';

export interface ScalarRejectionOptions extends BoundsOptions, CountOptions, AttemptsOptions {
  field: Pick<ScalarField, 'sample'>;
  normalize?: 'none' | 'clamp01';
  minAcceptance?: number;
  maxAcceptance?: number;
}

function acceptanceAt(options: ScalarRejectionOptions, x: number, y: number): number {
  const raw = options.field.sample(x, y);
  const normalized = options.normalize === 'clamp01' ? clamp01(raw) : raw;
  const min = options.minAcceptance ?? 0;
  const max = options.maxAcceptance ?? 1;
  return clamp01(min + normalized * (max - min));
}

export function weightedRejectionPoints(
  options: ScalarRejectionOptions,
  runtime: SamplingRuntime,
): SamplingResult {
  const maxAttempts = options.maxAttempts ?? options.count * 20;
  const points = [];
  let attempts = 0;
  let rejected = 0;

  while (points.length < options.count && attempts < maxAttempts) {
    attempts++;
    const point = randomPointInRect(options.bounds, runtime.rng);
    const acceptance = acceptanceAt(options, point.x, point.y);
    if (acceptance >= 1 || runtime.rng.next() <= acceptance) {
      points.push(point);
    } else {
      rejected++;
    }
  }

  return {
    points,
    attempts,
    rejected,
    terminatedBy: points.length >= options.count ? 'count' : 'maxAttempts',
  };
}

