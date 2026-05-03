import type { ComputedField, FieldSample } from './evaluate.ts';
import { sampleField } from './evaluate.ts';
import type { Rect, Vec2 } from '$lib/geometry';
import { PointProximityHash, type PointProximityIndex } from '$lib/sampling';
import type { IntegrationModifiers } from './integration.ts';
import { applyIntegrationModifiers, defaultIntegrationModifiers } from './integration.ts';
import type { StreamlineBoundaryPolicy } from './boundary.ts';
import { applyBoundaryPolicy } from './boundary.ts';

export interface FieldSampler {
  sample(x: number, y: number): FieldSample;
}

export function samplerFromComputedField(field: ComputedField): FieldSampler {
  return {
    sample: (x: number, y: number) => sampleField(field, x, y),
  };
}

export type TerminationReason =
  | 'boundary'
  | 'tooClose'
  | 'maxLength'
  | 'maxSteps'
  | 'invalidSample'
  | 'singularity'
  | 'stagnation'
  | 'insideObstacle'
  | 'loop'
  | 'minStep'
  | 'collision'
  | 'userCallback';

export type CallbackTerminationReason = Exclude<
  TerminationReason,
  'invalidSample' | 'singularity'
>;

export interface StreamlinePoint {
  x: number;
  y: number;
  angle: number;
  speed: number;
  distance: number;
  travelAngle?: number;
  stepSize?: number;
}

export interface BaseStreamline {
  id: number;
  seed: Vec2;
  points: StreamlinePoint[];
  seedIndex: number;
  length: number;
  termination: {
    forward?: TerminationReason;
    backward?: TerminationReason;
  };
}

export type Streamline = BaseStreamline;

export type StreamlineWithSamples<TSample> = BaseStreamline & {
  samples: TSample[];
};

export interface TraceContext {
  stepIndex: number;
  direction: 'seed' | 'forward' | 'backward';
  stepSize: number;
  rawSample: FieldSample;
  arcLength: number;
}

export type TraceStopResult = boolean | CallbackTerminationReason | undefined;

export interface TraceCallbacks<TSample = unknown> {
  samplePoint?: (point: StreamlinePoint, ctx: TraceContext) => TSample;
  shouldStop?: (point: StreamlinePoint, ctx: TraceContext) => TraceStopResult;
}

export interface TraceConfig {
  bounds: Rect;
  maxLength?: number;
  maxSteps?: number;
  stepSize?: number;
  minStepSize?: number;
  stagnationThreshold?: number;
  growthDir?: 'forward' | 'backward' | 'both';
  modifiers?: IntegrationModifiers;
  proximity?: PointProximityIndex;
  dTest?: number;
  detectLoops?: boolean;
  loopCellSize?: number;
  boundary?: StreamlineBoundaryPolicy;
}

interface NormalizedTraceConfig {
  bounds: Rect;
  maxLength: number;
  maxSteps: number;
  stepSize: number;
  minStepSize: number;
  stagnationThreshold: number;
  growthDir: 'forward' | 'backward' | 'both';
  modifiers: IntegrationModifiers;
  proximity?: PointProximityIndex;
  dTest: number;
  detectLoops: boolean;
  loopCellSize: number;
  boundary?: StreamlineBoundaryPolicy;
}

interface HalfTrace<TSample> {
  points: StreamlinePoint[];
  samples: TSample[];
  reason: TerminationReason;
}

type SampleResult =
  | { ok: true; sample: FieldSample }
  | { ok: false; reason: 'invalidSample' | 'singularity' };

function isComputedField(value: FieldSampler | ComputedField): value is ComputedField {
  return (
    typeof (value as ComputedField).angleCols === 'number' &&
    (value as ComputedField).angles instanceof Float32Array
  );
}

function asSampler(value: FieldSampler | ComputedField): FieldSampler {
  return isComputedField(value) ? samplerFromComputedField(value) : value;
}

function normalizeConfig(config: TraceConfig): NormalizedTraceConfig {
  const stepSize = config.stepSize ?? 5;
  return {
    bounds: config.bounds,
    maxLength: config.maxLength ?? Infinity,
    maxSteps: config.maxSteps ?? 10000,
    stepSize,
    minStepSize: config.minStepSize ?? 0.5,
    stagnationThreshold: config.stagnationThreshold ?? 0.01,
    growthDir: config.growthDir ?? 'both',
    modifiers: config.modifiers ?? defaultIntegrationModifiers(),
    proximity: config.proximity,
    dTest: config.dTest ?? 0,
    detectLoops: config.detectLoops ?? false,
    loopCellSize: config.loopCellSize ?? stepSize,
    boundary: config.boundary,
  };
}

function isInsideBounds(point: Vec2, bounds: Rect): boolean {
  return (
    point.x >= bounds.x &&
    point.x <= bounds.x + bounds.width &&
    point.y >= bounds.y &&
    point.y <= bounds.y + bounds.height
  );
}

function safeSample(sampler: FieldSampler, x: number, y: number): SampleResult {
  let sample: FieldSample;
  try {
    sample = sampler.sample(x, y);
  } catch {
    return { ok: false, reason: 'invalidSample' };
  }
  if (
    sample == null ||
    typeof sample.angle !== 'number' ||
    typeof sample.speed !== 'number'
  ) {
    return { ok: false, reason: 'invalidSample' };
  }
  if (!Number.isFinite(sample.angle) || !Number.isFinite(sample.speed)) {
    return { ok: false, reason: 'singularity' };
  }
  return { ok: true, sample };
}

function stopReasonForSpeed(sample: FieldSample, config: NormalizedTraceConfig): TerminationReason | null {
  if (sample.speed === 0) return 'insideObstacle';
  if (sample.speed < config.stagnationThreshold) return 'stagnation';
  return null;
}

function growHalf<TSample>(
  direction: 'forward' | 'backward',
  sampler: FieldSampler,
  seed: Vec2,
  config: NormalizedTraceConfig,
  callbacks?: TraceCallbacks<TSample>,
): HalfTrace<TSample> {
  let x = seed.x;
  let y = seed.y;
  let arcLength = 0;
  let drift = 0;
  let previousAngle: number | undefined;
  const points: StreamlinePoint[] = [];
  const samples: TSample[] = [];
  const loopIndex = config.detectLoops
    ? new PointProximityHash(config.loopCellSize, config.bounds.width, config.bounds.height)
    : null;
  loopIndex?.insertPoint(seed);

  for (let stepIndex = 0; stepIndex < config.maxSteps; stepIndex++) {
    const current = safeSample(sampler, x, y);
    if (!current.ok) return { points, samples, reason: current.reason };
    const speedStop = stopReasonForSpeed(current.sample, config);
    if (speedStop) return { points, samples, reason: speedStop };
    if (arcLength >= config.maxLength) return { points, samples, reason: 'maxLength' };

    const baseAngle = direction === 'backward' ? current.sample.angle + Math.PI : current.sample.angle;
    const modified = applyIntegrationModifiers(
      baseAngle,
      current.sample.speed,
      config.stepSize,
      config.modifiers,
      drift,
      previousAngle,
    );
    drift = modified.cumulativeDrift;
    let effectiveStep = modified.stepSize;

    const remaining = config.maxLength - arcLength;
    if (effectiveStep > remaining) effectiveStep = remaining;
    if (effectiveStep <= 0) return { points, samples, reason: 'maxLength' };
    if (effectiveStep < config.minStepSize && remaining >= config.minStepSize) {
      return { points, samples, reason: 'minStep' };
    }

    let nx = x + Math.cos(modified.angle) * effectiveStep;
    let ny = y + Math.sin(modified.angle) * effectiveStep;
    let currentAngle = modified.angle;

    if (!isInsideBounds({ x: nx, y: ny }, config.bounds)) {
      if (!config.boundary) {
        return { points, samples, reason: 'boundary' };
      }
      const action = applyBoundaryPolicy(config.boundary, nx, ny, currentAngle, direction);
      if (action.type === 'stop') {
        return { points, samples, reason: 'boundary' };
      }
      if (action.type === 'kill') {
        return { points, samples, reason: 'boundary' };
      }
      // action.type === 'continue'
      nx = action.x;
      ny = action.y;
      currentAngle = action.angle;
    }

    if (
      config.proximity &&
      config.dTest > 0 &&
      config.proximity.hasNearPoint(nx, ny, config.dTest)
    ) {
      return { points, samples, reason: 'tooClose' };
    }
    if (
      loopIndex &&
      loopIndex.hasNearPoint(nx, ny, Math.max(effectiveStep * 0.5, config.minStepSize))
    ) {
      return { points, samples, reason: 'loop' };
    }

    const candidateSample = safeSample(sampler, nx, ny);
    if (!candidateSample.ok) return { points, samples, reason: candidateSample.reason };
    const candidateSpeedStop = stopReasonForSpeed(candidateSample.sample, config);
    if (candidateSpeedStop) return { points, samples, reason: candidateSpeedStop };

    const candidate: StreamlinePoint = {
      x: nx,
      y: ny,
      angle: candidateSample.sample.angle,
      speed: candidateSample.sample.speed,
      distance: arcLength + effectiveStep,
      travelAngle: currentAngle,
      stepSize: effectiveStep,
    };
    const ctx: TraceContext = {
      stepIndex,
      direction,
      stepSize: effectiveStep,
      rawSample: candidateSample.sample,
      arcLength,
    };
    const stop = callbacks?.shouldStop?.(candidate, ctx);
    if (stop === true) return { points, samples, reason: 'userCallback' };
    if (typeof stop === 'string') return { points, samples, reason: stop };

    points.push(candidate);
    loopIndex?.insertPoint(candidate);
    if (callbacks?.samplePoint) samples.push(callbacks.samplePoint(candidate, ctx));
    x = nx;
    y = ny;
    arcLength += effectiveStep;
    previousAngle = modified.angle;
  }

  return { points, samples, reason: 'maxSteps' };
}

function maxDistance(points: StreamlinePoint[]): number {
  let max = 0;
  for (const point of points) max = Math.max(max, point.distance);
  return max;
}

export function traceStreamline(
  sampler: FieldSampler | ComputedField,
  seed: Vec2,
  config: TraceConfig,
  id?: number,
): Streamline;
export function traceStreamline<TSample>(
  sampler: FieldSampler | ComputedField,
  seed: Vec2,
  config: TraceConfig,
  callbacks: TraceCallbacks<TSample>,
  id?: number,
): StreamlineWithSamples<TSample>;
export function traceStreamline<TSample>(
  samplerOrField: FieldSampler | ComputedField,
  seed: Vec2,
  config: TraceConfig,
  callbacksOrId?: TraceCallbacks<TSample> | number,
  maybeId?: number,
): Streamline | StreamlineWithSamples<TSample> {
  const callbacks = typeof callbacksOrId === 'object' ? callbacksOrId : undefined;
  const id = typeof callbacksOrId === 'number' ? callbacksOrId : (maybeId ?? 0);
  const sampler = asSampler(samplerOrField);
  const normalized = normalizeConfig(config);

  const seedSample = safeSample(sampler, seed.x, seed.y);
  if (!seedSample.ok && callbacks?.samplePoint) {
    return {
      id,
      seed,
      points: [],
      seedIndex: 0,
      length: 0,
      termination: { forward: seedSample.reason, backward: seedSample.reason },
      samples: [],
    };
  }
  const seedPoint: StreamlinePoint = {
    x: seed.x,
    y: seed.y,
    angle: seedSample.ok ? seedSample.sample.angle : 0,
    speed: seedSample.ok ? seedSample.sample.speed : 0,
    distance: 0,
  };
  const seedSamples: TSample[] = [];
  if (callbacks?.samplePoint && seedSample.ok) {
    seedSamples.push(callbacks.samplePoint(seedPoint, {
      stepIndex: -1,
      direction: 'seed',
      stepSize: 0,
      rawSample: seedSample.sample,
      arcLength: 0,
    }));
  }

  const shouldGrowForward = normalized.growthDir === 'forward' || normalized.growthDir === 'both';
  const shouldGrowBackward = normalized.growthDir === 'backward' || normalized.growthDir === 'both';
  const forward = shouldGrowForward
    ? growHalf('forward', sampler, seed, normalized, callbacks)
    : { points: [], samples: [], reason: undefined };
  const backward = shouldGrowBackward
    ? growHalf('backward', sampler, seed, normalized, callbacks)
    : { points: [], samples: [], reason: undefined };

  const backwardPoints = [...backward.points].reverse();
  const backwardSamples = [...backward.samples].reverse();
  const points = [...backwardPoints, seedPoint, ...forward.points];
  const samples = [...backwardSamples, ...seedSamples, ...forward.samples];
  const base: Streamline = {
    id,
    seed,
    points,
    seedIndex: backwardPoints.length,
    length: maxDistance(backward.points) + maxDistance(forward.points),
    termination: {
      forward: forward.reason,
      backward: backward.reason,
    },
  };

  if (!callbacks?.samplePoint) return base;
  return { ...base, samples };
}
