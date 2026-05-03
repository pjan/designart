import type { ScalarField } from '$lib/scalarfield';
import type { Vec2 } from '$lib/geometry';
import type {
  AttemptsOptions,
  BoundsOptions,
  CountOptions,
  SamplingResult,
  SamplingRuntime,
  WeightedPoint,
} from './types.ts';
import { assertPositiveFinite, clamp01, inBounds } from './types.ts';
import { randomPointInRect } from './rect.ts';

export interface PoissonDiskOptions extends BoundsOptions, AttemptsOptions {
  spacing: number;
  count?: number;
  candidatesPerActive?: number;
  initialPoint?: Vec2;
}

export interface VariablePoissonDiskOptions extends BoundsOptions, AttemptsOptions {
  minSpacing: number;
  maxSpacing: number;
  density: Pick<ScalarField, 'sample'>;
  count?: number;
  candidatesPerActive?: number;
  initialPoint?: Vec2;
}

export interface BestCandidateOptions extends BoundsOptions, CountOptions {
  candidatesPerPoint?: number;
  initialPoint?: Vec2;
}

interface PoissonState {
  cellSize: number;
  gridW: number;
  gridH: number;
  grid: number[];
  samples: WeightedPoint[];
  active: number[];
}

function makeState(bounds: BoundsOptions['bounds'], cellSize: number): PoissonState {
  const gridW = Math.max(1, Math.ceil(bounds.width / cellSize));
  const gridH = Math.max(1, Math.ceil(bounds.height / cellSize));
  return {
    cellSize,
    gridW,
    gridH,
    grid: new Array<number>(gridW * gridH).fill(-1),
    samples: [],
    active: [],
  };
}

function gridIndex(point: Vec2, bounds: BoundsOptions['bounds'], state: PoissonState): number {
  const gx = Math.max(0, Math.min(state.gridW - 1, Math.floor((point.x - bounds.x) / state.cellSize)));
  const gy = Math.max(0, Math.min(state.gridH - 1, Math.floor((point.y - bounds.y) / state.cellSize)));
  return gx + gy * state.gridW;
}

function insert(point: WeightedPoint, bounds: BoundsOptions['bounds'], state: PoissonState): void {
  const idx = state.samples.length;
  state.samples.push(point);
  state.active.push(idx);
  state.grid[gridIndex(point, bounds, state)] = idx;
}

function fixedRadius(_point: Vec2, spacing: number): number {
  return spacing;
}

function variableRadius(point: Vec2, options: VariablePoissonDiskOptions): number {
  const min = Math.min(options.minSpacing, options.maxSpacing);
  const max = Math.max(options.minSpacing, options.maxSpacing);
  const density = clamp01(options.density.sample(point.x, point.y));
  return max - density * (max - min);
}

function validCandidate(
  point: WeightedPoint,
  bounds: BoundsOptions['bounds'],
  state: PoissonState,
  maxSpacing: number,
): boolean {
  if (!inBounds(point, bounds)) return false;
  const gx = Math.floor((point.x - bounds.x) / state.cellSize);
  const gy = Math.floor((point.y - bounds.y) / state.cellSize);
  const search = Math.ceil(maxSpacing / state.cellSize);
  const radius = point.radius ?? maxSpacing;
  for (let y = Math.max(0, gy - search); y <= Math.min(state.gridH - 1, gy + search); y++) {
    for (let x = Math.max(0, gx - search); x <= Math.min(state.gridW - 1, gx + search); x++) {
      const sampleIdx = state.grid[x + y * state.gridW];
      if (sampleIdx == null || sampleIdx < 0) continue;
      const other = state.samples[sampleIdx];
      if (!other) continue;
      const minDist = Math.max(radius, other.radius ?? radius);
      if (Math.hypot(point.x - other.x, point.y - other.y) < minDist) return false;
    }
  }
  return true;
}

function poissonImpl(
  options: PoissonDiskOptions | VariablePoissonDiskOptions,
  runtime: SamplingRuntime,
  radiusAt: (point: Vec2) => number,
  minSpacing: number,
  maxSpacing: number,
): SamplingResult<WeightedPoint> {
  assertPositiveFinite(minSpacing, 'minSpacing');
  assertPositiveFinite(maxSpacing, 'maxSpacing');
  const candidatesPerActive = options.candidatesPerActive ?? 30;
  const target = options.count ?? Infinity;
  const maxAttempts = options.maxAttempts ?? Infinity;
  const state = makeState(options.bounds, minSpacing / Math.SQRT2);
  let attempts = 0;
  let rejected = 0;

  const first = options.initialPoint && inBounds(options.initialPoint, options.bounds)
    ? options.initialPoint
    : randomPointInRect(options.bounds, runtime.rng);
  attempts++;
  insert({ ...first, radius: radiusAt(first), attempt: attempts }, options.bounds, state);

  while (state.active.length > 0 && state.samples.length < target && attempts < maxAttempts) {
    const activeSlot = Math.floor(runtime.rng.next() * state.active.length);
    const sampleIdx = state.active[activeSlot];
    if (sampleIdx == null) break;
    const origin = state.samples[sampleIdx];
    if (!origin) {
      state.active.splice(activeSlot, 1);
      continue;
    }
    const originRadius = origin.radius ?? minSpacing;
    let found = false;
    for (let attempt = 0; attempt < candidatesPerActive && attempts < maxAttempts; attempt++) {
      attempts++;
      const angle = runtime.rng.next() * Math.PI * 2;
      const distance = originRadius * (1 + runtime.rng.next());
      const candidateBase = {
        x: origin.x + Math.cos(angle) * distance,
        y: origin.y + Math.sin(angle) * distance,
      };
      const candidate = {
        ...candidateBase,
        radius: radiusAt(candidateBase),
        attempt: attempts,
      };
      if (!validCandidate(candidate, options.bounds, state, maxSpacing)) {
        rejected++;
        continue;
      }
      insert(candidate, options.bounds, state);
      found = true;
      break;
    }
    if (!found) state.active.splice(activeSlot, 1);
  }

  const finiteTarget = Number.isFinite(target) ? target : undefined;
  const points = state.samples.slice(0, finiteTarget);
  return {
    points,
    attempts,
    rejected,
    terminatedBy: Number.isFinite(target) && points.length >= target
      ? 'count'
      : attempts >= maxAttempts
        ? 'maxAttempts'
        : 'exhausted',
  };
}

export function poissonDiskPoints(
  options: PoissonDiskOptions,
  runtime: SamplingRuntime,
): SamplingResult<WeightedPoint> {
  assertPositiveFinite(options.spacing, 'spacing');
  return poissonImpl(
    options,
    runtime,
    (point) => fixedRadius(point, options.spacing),
    options.spacing,
    options.spacing,
  );
}

export function variablePoissonDiskPoints(
  options: VariablePoissonDiskOptions,
  runtime: SamplingRuntime,
): SamplingResult<WeightedPoint> {
  assertPositiveFinite(options.minSpacing, 'minSpacing');
  assertPositiveFinite(options.maxSpacing, 'maxSpacing');
  const minSpacing = Math.min(options.minSpacing, options.maxSpacing);
  const maxSpacing = Math.max(options.minSpacing, options.maxSpacing);
  return poissonImpl(
    options,
    runtime,
    (point) => variableRadius(point, options),
    minSpacing,
    maxSpacing,
  );
}

function nearestDistanceSq(point: Vec2, points: readonly Vec2[]): number {
  if (points.length === 0) return Infinity;
  let best = Infinity;
  for (const other of points) {
    const dx = point.x - other.x;
    const dy = point.y - other.y;
    best = Math.min(best, dx * dx + dy * dy);
  }
  return best;
}

export function bestCandidatePoints(
  options: BestCandidateOptions,
  runtime: SamplingRuntime,
): SamplingResult<WeightedPoint> {
  const candidatesPerPoint = options.candidatesPerPoint ?? 30;
  assertPositiveFinite(candidatesPerPoint, 'candidatesPerPoint');
  const points: WeightedPoint[] = [];
  let attempts = 0;

  if (options.count <= 0) {
    return { points, attempts, rejected: 0, terminatedBy: 'count' };
  }

  const first = options.initialPoint && inBounds(options.initialPoint, options.bounds)
    ? options.initialPoint
    : randomPointInRect(options.bounds, runtime.rng);
  attempts++;
  points.push({ ...first, sourceIndex: 0, attempt: attempts });

  while (points.length < options.count) {
    let bestPoint: Vec2 | undefined;
    let bestDistance = -Infinity;
    for (let i = 0; i < candidatesPerPoint; i++) {
      attempts++;
      const candidate = randomPointInRect(options.bounds, runtime.rng);
      const distance = nearestDistanceSq(candidate, points);
      if (distance > bestDistance) {
        bestDistance = distance;
        bestPoint = candidate;
      }
    }
    if (!bestPoint) break;
    points.push({
      ...bestPoint,
      sourceIndex: points.length,
      radius: Math.sqrt(bestDistance),
      attempt: attempts,
    });
  }

  return {
    points,
    attempts,
    rejected: Math.max(0, attempts - points.length),
    terminatedBy: 'count',
  };
}
