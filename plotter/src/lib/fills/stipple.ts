import { aabbToRect } from '$lib/geometry';
import type { RandomStream } from '$lib/random';
import {
  bestCandidatePoints,
  jitteredR2Points,
  poissonDiskPoints,
  r2Points,
  variablePoissonDiskPoints,
  weightedRejectionPoints,
} from '$lib/sampling';
import type { ScalarField } from '$lib/scalarfield';
import type { FillPoint, FillResult, StippleFillOptions } from './types.ts';
import { sampleFillDensity } from './density.ts';
import { fillRegionBounds, fillRegionContains } from './region.ts';
import { fillPointResult } from './result.ts';

export function generateStippleFill(options: StippleFillOptions, runtime?: { rng: RandomStream }): FillResult {
  const count = Math.max(0, Math.floor(options.count));
  if (count === 0) return fillPointResult([]);
  const rng = runtime?.rng;
  const bounds = aabbToRect(fillRegionBounds(options.region));
  const radius = normalizeRadius(options.radius);
  const density = densityField(options);
  let attempts = 0;
  let rejected = 0;
  const candidates = (() => {
    switch (options.method) {
      case 'poisson': {
        requireRuntime(rng, 'poisson');
        const result = poissonDiskPoints({
          bounds,
          spacing: options.minSpacing ?? options.maxSpacing ?? 8,
          count,
          maxAttempts: options.maxAttempts ?? 30 * count,
          candidatesPerActive: 30,
        }, { rng });
        attempts = result.attempts;
        rejected = result.rejected;
        return result.points;
      }
      case 'variablePoisson': {
        requireRuntime(rng, 'variablePoisson');
        const result = variablePoissonDiskPoints({
          bounds,
          minSpacing: options.minSpacing ?? 6,
          maxSpacing: options.maxSpacing ?? Math.max(options.minSpacing ?? 6, 24),
          density,
          count,
          maxAttempts: options.maxAttempts ?? 30 * count,
          candidatesPerActive: 30,
        }, { rng });
        attempts = result.attempts;
        rejected = result.rejected;
        return result.points;
      }
      case 'bestCandidate': {
        requireRuntime(rng, 'bestCandidate');
        const result = bestCandidatePoints({
          bounds,
          count,
          candidatesPerPoint: 30,
        }, { rng });
        attempts = result.attempts;
        rejected = result.rejected;
        return result.points;
      }
      case 'r2':
        attempts = count;
        return r2Points({ bounds, count });
      case 'jitteredR2':
        attempts = count;
        return jitteredR2Points({ bounds, count, jitterScale: 0.35 });
      case 'weightedRejection':
      default: {
        requireRuntime(rng, 'weightedRejection');
        const result = weightedRejectionPoints({
          bounds,
          count,
          maxAttempts: options.maxAttempts ?? count * 20,
          field: density,
        }, { rng });
        attempts = result.attempts;
        rejected = result.rejected;
        return result.points;
      }
    }
  })();

  const points: FillPoint[] = [];
  for (const candidate of candidates) {
    if (points.length >= count) break;
    if (!fillRegionContains(options.region, candidate)) {
      rejected++;
      continue;
    }
    const weight = sampleFillDensity(options.density, candidate);
    if (weight <= 0) {
      rejected++;
      continue;
    }
    points.push({
      point: { x: candidate.x, y: candidate.y },
      weight,
      radius: radius[0] === radius[1] ? radius[0] : (rng ? rng.float(radius[0], radius[1]) : (radius[0] + radius[1]) * 0.5),
      role: 'stipple',
    });
  }

  return fillPointResult(points, { generated: attempts || candidates.length, accepted: points.length, rejected });
}

function densityField(options: StippleFillOptions): ScalarField {
  return {
    metadata: { kind: 'transform', rangeKind: 'unit', label: 'fill density' },
    sample: (x, y) => sampleFillDensity(options.density, { x, y }),
  };
}

function normalizeRadius(radius: StippleFillOptions['radius']): readonly [number, number] {
  if (typeof radius === 'number') return [Math.max(0, radius), Math.max(0, radius)];
  if (Array.isArray(radius)) return [Math.min(radius[0], radius[1]), Math.max(radius[0], radius[1])];
  return [1.5, 1.5];
}

function requireRuntime<T>(rng: T | undefined, method: string): asserts rng is T {
  if (!rng) throw new Error(`${method} stipple requires an rng runtime`);
}
