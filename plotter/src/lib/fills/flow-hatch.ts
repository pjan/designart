import { aabbToRect, vec2FromAngle } from '$lib/geometry';
import type { RandomStream } from '$lib/random';
import { gridPoints } from '$lib/sampling';
import type { FillResult, FillVectorSampler, FlowHatchFillOptions, FlowHatchSeedMethod } from './types.ts';
import { sampleFillDensity } from './density.ts';
import { fillRegionBounds, fillRegionContains } from './region.ts';
import { fillLineResult } from './result.ts';

export function generateFlowHatchFill(options: FlowHatchFillOptions, runtime?: { rng: RandomStream }): FillResult {
  if (!Number.isFinite(options.stepSize) || options.stepSize <= 0) throw new Error('stepSize must be a positive finite number');
  if (options.maxLength <= 0) return fillLineResult([]);
  const seedMethod = (options.seedMethod ?? 'random') as FlowHatchSeedMethod;
  const seeds = seedPoints(options, seedMethod, runtime?.rng);
  const lines = seeds.map((seed) => integrate(seed, options.sampler, options))
    .filter((points) => polylineLength(points) >= (options.minLength ?? 0))
    .map((points) => ({ points, role: 'flow', width: 1.4 }));
  return fillLineResult(lines, { generated: seeds.length, accepted: lines.length, fragments: lines.length });
}

function seedPoints(options: FlowHatchFillOptions, seedMethod: FlowHatchSeedMethod, rng?: RandomStream) {
  const bounds = aabbToRect(fillRegionBounds(options.region));
  const target = Math.max(0, Math.floor(options.count));
  const candidates = seedMethod === 'random'
    ? randomSeeds(bounds, target * 8, requireRuntime(rng, 'random flow hatch seeds'))
    : seedMethod === 'jitteredGrid'
      ? gridPoints({ bounds, spacing: Math.max(1, options.stepSize * 3), jitterSigma: options.stepSize }, { rng: requireRuntime(rng, 'jitteredGrid flow hatch seeds') })
      : gridPoints({ bounds, spacing: Math.max(1, options.stepSize * 3) });
  const out = [];
  for (const point of candidates) {
    if (out.length >= target) break;
    if (!fillRegionContains(options.region, point)) continue;
    if (sampleFillDensity(options.density, point) <= 0) continue;
    out.push(point);
  }
  return out;
}

function integrate(seed: { x: number; y: number }, sampler: FillVectorSampler, options: FlowHatchFillOptions) {
  const points = [];
  let point = { ...seed };
  let length = 0;
  const maxPoints = Math.max(2, Math.ceil(options.maxLength / options.stepSize) + 1);

  while (length <= options.maxLength && points.length < maxPoints && fillRegionContains(options.region, point)) {
    points.push(point);
    const sample = sampler.sample(point.x, point.y);
    if (!Number.isFinite(sample.angle)) break;
    const delta = vec2FromAngle(sample.angle, options.stepSize);
    point = { x: point.x + delta.x, y: point.y + delta.y };
    length += options.stepSize;
  }

  return points;
}

function randomSeeds(bounds: { x: number; y: number; width: number; height: number }, count: number, rng: RandomStream) {
  return Array.from({ length: count }, () => ({
    x: rng.float(bounds.x, bounds.x + bounds.width),
    y: rng.float(bounds.y, bounds.y + bounds.height),
  }));
}

function polylineLength(points: readonly { x: number; y: number }[]): number {
  let length = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    if (!a || !b) continue;
    length += Math.hypot(b.x - a.x, b.y - a.y);
  }
  return length;
}

function requireRuntime<T>(rng: T | undefined, message: string): T {
  if (!rng) throw new Error(`${message} requires an rng runtime`);
  return rng;
}
