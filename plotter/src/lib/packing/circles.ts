import type { Circle, Rect, Vec2 } from '$lib/geometry';
import type { RngLike } from '$lib/random';
import type {
  CandidateSamplerFn,
  CirclePackingOptions,
  PackedCircle,
  PackingResult,
  PackingRuntime,
  PackingTerminationReason,
  CandidateSelection,
  RadiusSamplerFn,
  RadiusSamplerPreset,
} from './types.ts';

const EPSILON = 1e-9;

export interface NormalizedCirclePackingOptions {
  readonly bounds: Rect;
  readonly count: number;
  readonly minRadius: number;
  readonly maxRadius: number;
  readonly spacing: number;
  readonly maxAttempts: number;
  readonly maxConsecutiveRejects: number;
  readonly centerBias: number;
  readonly seededCircles: readonly Circle[];
  readonly radiusSampler: RadiusSamplerFn | RadiusSamplerPreset;
  readonly candidateSampler?: CandidateSamplerFn;
  readonly candidateSelection: CandidateSelection;
  readonly candidatesPerAttempt: number;
  readonly shrinkToFit: boolean;
  readonly overlapProbability: number;
}

export interface DomainCallbacks {
  readonly bounds: Rect;
  rawDomainDistance(point: Vec2, targetRadius: number | null): number;
  defaultCandidate(rng: RngLike, bounds: Rect, centerBias: number): Vec2;
  validateSeed(
    circle: Circle,
    prior: readonly PackedCircle[],
    options: NormalizedCirclePackingOptions,
  ): number;
}

interface CandidateEvaluation {
  readonly candidate: Vec2;
  readonly sampledRadius: number | null;
  readonly domainFitRadius: number;
  readonly strictClearance: number;
  readonly strictRadius: number | null;
  readonly score: number;
}

export class CircleSpatialHash {
  readonly cellSize: number;
  private readonly cells = new Map<string, PackedCircle[]>();

  constructor(cellSize: number) {
    if (!Number.isFinite(cellSize) || cellSize <= 0)
      throw new Error('cellSize must be positive and finite');
    this.cellSize = cellSize;
  }

  insert(circle: PackedCircle): void {
    const key = this.keyFor(circle.x, circle.y);
    const bucket = this.cells.get(key);
    if (bucket) bucket.push(circle);
    else this.cells.set(key, [circle]);
  }

  query(x: number, y: number, radius: number): readonly PackedCircle[] {
    const minCellX = Math.floor((x - radius) / this.cellSize);
    const maxCellX = Math.floor((x + radius) / this.cellSize);
    const minCellY = Math.floor((y - radius) / this.cellSize);
    const maxCellY = Math.floor((y + radius) / this.cellSize);
    const seen = new Set<PackedCircle>();
    const result: PackedCircle[] = [];

    for (let cellY = minCellY; cellY <= maxCellY; cellY++) {
      for (let cellX = minCellX; cellX <= maxCellX; cellX++) {
        const bucket = this.cells.get(`${cellX},${cellY}`);
        if (!bucket) continue;
        for (const circle of bucket) {
          if (seen.has(circle)) continue;
          seen.add(circle);
          result.push(circle);
        }
      }
    }

    return result;
  }

  private keyFor(x: number, y: number): string {
    return `${Math.floor(x / this.cellSize)},${Math.floor(y / this.cellSize)}`;
  }
}

export function packCircles(
  options: CirclePackingOptions,
  runtime: PackingRuntime,
): PackingResult<PackedCircle> {
  const normalized = normalizeCirclePackingOptions(options);
  return packWithDomain(normalized, runtime, {
    bounds: normalized.bounds,
    rawDomainDistance(point) {
      return Math.min(
        point.x - normalized.bounds.x,
        normalized.bounds.x + normalized.bounds.width - point.x,
        point.y - normalized.bounds.y,
        normalized.bounds.y + normalized.bounds.height - point.y,
      );
    },
    defaultCandidate: defaultRectCandidate,
    validateSeed(circle, prior, normalizedOptions) {
      const rawDomainDistance = Math.min(
        circle.center.x - normalizedOptions.bounds.x,
        normalizedOptions.bounds.x + normalizedOptions.bounds.width - circle.center.x,
        circle.center.y - normalizedOptions.bounds.y,
        normalizedOptions.bounds.y + normalizedOptions.bounds.height - circle.center.y,
      );
      return validateSeedCircle(circle, rawDomainDistance, prior, normalizedOptions);
    },
  });
}

export function circlePackingCoverage(
  circles: readonly PackedCircle[],
  boundsArea: number,
): number {
  if (!Number.isFinite(boundsArea) || boundsArea <= 0)
    throw new Error('boundsArea must be positive and finite');
  let area = 0;
  for (const circle of circles) area += Math.PI * circle.radius * circle.radius;
  return area / boundsArea;
}

export function packWithDomain(
  options: NormalizedCirclePackingOptions,
  runtime: PackingRuntime,
  domain: DomainCallbacks,
  boundsArea = options.bounds.width * options.bounds.height,
): PackingResult<PackedCircle> {
  if (!runtime?.rng) throw new Error('PackingRuntime with rng is required');
  const items: PackedCircle[] = [];
  const hash = new CircleSpatialHash(options.maxRadius + options.spacing);
  let maxAcceptedRadius = 0;

  for (const seed of options.seededCircles) {
    const clearance = domain.validateSeed(seed, items, options);
    const packed: PackedCircle = {
      x: seed.center.x,
      y: seed.center.y,
      radius: seed.radius,
      attempt: 0,
      clearance,
      fixed: true,
    };
    items.push(packed);
    hash.insert(packed);
    maxAcceptedRadius = Math.max(maxAcceptedRadius, packed.radius);
  }

  if (options.count === 0) {
    return {
      items,
      attempts: 0,
      rejected: 0,
      coverage: circlePackingCoverage(items, boundsArea),
      terminatedBy: 'count',
    };
  }

  let attempts = 0;
  let rejected = 0;
  let consecutiveRejects = 0;
  let generatedCount = 0;
  let terminatedBy: PackingTerminationReason;

  while (
    generatedCount < options.count &&
    attempts < options.maxAttempts &&
    consecutiveRejects < options.maxConsecutiveRejects
  ) {
    attempts++;
    const evaluation = selectCandidateEvaluation(
      options,
      runtime.rng,
      domain,
      hash,
      maxAcceptedRadius,
    );
    if (!evaluation) {
      rejected++;
      consecutiveRejects++;
      continue;
    }

    let acceptedRadius: number | null = null;
    if (
      evaluation.strictRadius !== null &&
      evaluation.strictRadius >= options.minRadius &&
      evaluation.strictRadius <= evaluation.strictClearance + EPSILON
    ) {
      acceptedRadius = evaluation.strictRadius;
    } else if (
      options.overlapProbability > 0 &&
      overlapCanRespectDomain(options, evaluation) &&
      runtime.rng.next() < options.overlapProbability
    ) {
      acceptedRadius = overlapAcceptedRadius(options, evaluation);
    }

    if (acceptedRadius === null || acceptedRadius < options.minRadius) {
      rejected++;
      consecutiveRejects++;
      continue;
    }

    const accepted: PackedCircle = {
      x: evaluation.candidate.x,
      y: evaluation.candidate.y,
      radius: acceptedRadius,
      attempt: attempts,
      clearance: evaluation.strictClearance,
    };
    items.push(accepted);
    hash.insert(accepted);
    maxAcceptedRadius = Math.max(maxAcceptedRadius, accepted.radius);
    generatedCount++;
    consecutiveRejects = 0;
  }

  if (generatedCount >= options.count) terminatedBy = 'count';
  else if (attempts >= options.maxAttempts) terminatedBy = 'maxAttempts';
  else terminatedBy = 'saturated';

  return {
    items,
    attempts,
    rejected,
    coverage: circlePackingCoverage(items, boundsArea),
    terminatedBy,
  };
}

export function normalizeCirclePackingOptions(
  options: CirclePackingOptions,
): NormalizedCirclePackingOptions {
  validateRect(options.bounds, 'bounds');
  const count = integerOption(options.count, 'count', { allowZero: true });
  const minRadius = positiveFinite(options.minRadius, 'minRadius');
  const maxRadius = positiveFinite(options.maxRadius, 'maxRadius');
  if (minRadius > maxRadius) throw new Error('minRadius must be <= maxRadius');
  const spacing = nonNegativeFinite(options.spacing ?? 0, 'spacing');
  const maxAttempts = integerOption(options.maxAttempts ?? count * 200, 'maxAttempts', {
    allowZero: true,
  });
  const maxConsecutiveRejects = integerOption(
    options.maxConsecutiveRejects ?? Math.max(2000, count * 20),
    'maxConsecutiveRejects',
    { allowZero: true },
  );
  const centerBias = nonNegativeFinite(options.centerBias ?? 0, 'centerBias');
  const overlapProbability = options.overlapProbability ?? 0;
  if (!Number.isFinite(overlapProbability) || overlapProbability < 0 || overlapProbability > 1) {
    throw new Error('overlapProbability must be in [0, 1]');
  }
  const radiusSampler = options.radiusSampler ?? 'grow';
  if (typeof radiusSampler !== 'function' && !isRadiusSamplerPreset(radiusSampler)) {
    throw new Error('unknown radiusSampler preset');
  }
  const candidateSelection = options.candidateSelection ?? 'first';
  if (candidateSelection !== 'first' && candidateSelection !== 'bestClearance') {
    throw new Error('unknown candidateSelection');
  }
  const candidatesPerAttempt = integerOption(
    options.candidatesPerAttempt ?? 1,
    'candidatesPerAttempt',
    {
      allowZero: false,
    },
  );

  return {
    bounds: { ...options.bounds },
    count,
    minRadius,
    maxRadius,
    spacing,
    maxAttempts,
    maxConsecutiveRejects,
    centerBias,
    seededCircles: options.seededCircles ?? [],
    radiusSampler,
    candidateSampler: options.candidateSampler,
    candidateSelection,
    candidatesPerAttempt,
    shrinkToFit: options.shrinkToFit ?? false,
    overlapProbability,
  };
}

export function validateRect(rect: Rect, label: string): void {
  if (
    !Number.isFinite(rect.x) ||
    !Number.isFinite(rect.y) ||
    !Number.isFinite(rect.width) ||
    !Number.isFinite(rect.height) ||
    rect.width <= 0 ||
    rect.height <= 0
  ) {
    throw new Error(`${label} must have finite coordinates and positive size`);
  }
}

export function positiveFinite(value: number, label: string): number {
  if (!Number.isFinite(value) || value <= 0)
    throw new Error(`${label} must be positive and finite`);
  return value;
}

export function nonNegativeFinite(value: number, label: string): number {
  if (!Number.isFinite(value) || value < 0)
    throw new Error(`${label} must be non-negative and finite`);
  return value;
}

export function integerOption(
  value: number,
  label: string,
  options: { allowZero: boolean },
): number {
  if (!Number.isFinite(value) || value < 0 || (!options.allowZero && value === 0)) {
    throw new Error(`${label} is invalid`);
  }
  return Math.floor(value);
}

export function defaultRectCandidate(rng: RngLike, bounds: Rect, centerBias: number): Vec2 {
  const samples = 1 + Math.floor(Math.max(0, centerBias));
  let x = 0;
  let y = 0;
  for (let i = 0; i < samples; i++) {
    x += rng.next();
    y += rng.next();
  }
  return {
    x: bounds.x + (x / samples) * bounds.width,
    y: bounds.y + (y / samples) * bounds.height,
  };
}

export function validateSeedCircle(
  circle: Circle,
  rawDomainDistance: number,
  prior: readonly PackedCircle[],
  options: NormalizedCirclePackingOptions,
): number {
  if (!isFinitePoint(circle.center) || !Number.isFinite(circle.radius) || circle.radius <= 0) {
    throw new Error('seeded circle must have finite center and positive radius');
  }
  if (circle.radius < options.minRadius || circle.radius > options.maxRadius) {
    throw new Error('seeded circle radius must be within [minRadius, maxRadius]');
  }
  const domainFitRadius = rawDomainDistance - options.spacing;
  if (domainFitRadius + EPSILON < circle.radius)
    throw new Error('seeded circle does not fit domain');
  const neighborFitRadius = nearestNeighborFitRadius(circle.center, prior, options.spacing);
  if (neighborFitRadius + EPSILON < circle.radius) throw new Error('seeded circles overlap');
  return Math.min(domainFitRadius, neighborFitRadius);
}

function nearestNeighborFitRadius(
  point: Vec2,
  circles: readonly PackedCircle[],
  spacing: number,
): number {
  let fitRadius = Infinity;
  for (const circle of circles) {
    fitRadius = Math.min(
      fitRadius,
      Math.hypot(point.x - circle.x, point.y - circle.y) - circle.radius - spacing,
    );
  }
  return fitRadius;
}

function candidateForAttempt(
  options: NormalizedCirclePackingOptions,
  rng: RngLike,
  domain: DomainCallbacks,
): Vec2 {
  return options.candidateSampler
    ? options.candidateSampler(rng, domain.bounds)
    : domain.defaultCandidate(rng, domain.bounds, options.centerBias);
}

function selectCandidateEvaluation(
  options: NormalizedCirclePackingOptions,
  rng: RngLike,
  domain: DomainCallbacks,
  hash: CircleSpatialHash,
  maxAcceptedRadius: number,
): CandidateEvaluation | null {
  const probes = options.candidateSelection === 'bestClearance' ? options.candidatesPerAttempt : 1;
  let best: CandidateEvaluation | null = null;

  for (let probe = 0; probe < probes; probe++) {
    const evaluation = evaluateCandidate(options, rng, domain, hash, maxAcceptedRadius);
    if (!evaluation) continue;
    if (!best || evaluation.score > best.score) best = evaluation;
    if (options.candidateSelection === 'first') break;
  }

  return best;
}

function evaluateCandidate(
  options: NormalizedCirclePackingOptions,
  rng: RngLike,
  domain: DomainCallbacks,
  hash: CircleSpatialHash,
  maxAcceptedRadius: number,
): CandidateEvaluation | null {
  const candidate = candidateForAttempt(options, rng, domain);
  if (!isFinitePoint(candidate)) return null;

  const sampledRadius = sampleRadius(options, rng);
  const growMode = sampledRadius === null;
  const candidateRadius = growMode || options.shrinkToFit ? options.maxRadius : sampledRadius;
  const rawDomainDistance = domain.rawDomainDistance(candidate, sampledRadius);
  if (!Number.isFinite(rawDomainDistance)) return null;

  const domainFitRadius = rawDomainDistance - options.spacing;
  if (domainFitRadius < options.minRadius) return null;

  const searchRadius = candidateRadius + maxAcceptedRadius + options.spacing;
  const nearby = hash.query(candidate.x, candidate.y, searchRadius);
  const neighborFitRadius = nearestNeighborFitRadius(candidate, nearby, options.spacing);
  const strictClearance = Math.min(domainFitRadius, neighborFitRadius);
  const strictRadius = candidateStrictRadius(options, sampledRadius, strictClearance);
  const score = strictRadius && strictRadius >= options.minRadius ? strictRadius : strictClearance;

  return {
    candidate,
    sampledRadius,
    domainFitRadius,
    strictClearance,
    strictRadius,
    score,
  };
}

function candidateStrictRadius(
  options: NormalizedCirclePackingOptions,
  sampledRadius: number | null,
  strictClearance: number,
): number | null {
  if (sampledRadius === null) return Math.min(options.maxRadius, strictClearance);
  if (options.shrinkToFit) return Math.min(sampledRadius, strictClearance);
  return sampledRadius;
}

function overlapCanRespectDomain(
  options: NormalizedCirclePackingOptions,
  evaluation: CandidateEvaluation,
): boolean {
  if (evaluation.sampledRadius === null) return evaluation.domainFitRadius >= options.minRadius;
  const radius = options.shrinkToFit
    ? Math.min(evaluation.sampledRadius, evaluation.domainFitRadius)
    : evaluation.sampledRadius;
  return radius >= options.minRadius && radius <= evaluation.domainFitRadius + EPSILON;
}

function overlapAcceptedRadius(
  options: NormalizedCirclePackingOptions,
  evaluation: CandidateEvaluation,
): number | null {
  if (evaluation.sampledRadius === null)
    return Math.min(options.maxRadius, evaluation.domainFitRadius);
  return options.shrinkToFit
    ? Math.min(evaluation.sampledRadius, evaluation.domainFitRadius)
    : evaluation.sampledRadius;
}

function sampleRadius(options: NormalizedCirclePackingOptions, rng: RngLike): number | null {
  const sampler = options.radiusSampler;
  if (sampler === 'grow') return null;
  let value: number;
  if (sampler === 'uniform') {
    value = rng.next() * (options.maxRadius - options.minRadius) + options.minRadius;
  } else if (sampler === 'logUniform') {
    value = options.minRadius * Math.pow(options.maxRadius / options.minRadius, rng.next());
  } else if (sampler === 'exponential') {
    const span = options.maxRadius - options.minRadius;
    value = options.minRadius - Math.log(1 - rng.next() * (1 - Math.exp(-span)));
  } else {
    value = sampler(rng, options.minRadius, options.maxRadius);
  }
  if (!Number.isFinite(value)) value = options.minRadius;
  return Math.min(options.maxRadius, Math.max(options.minRadius, value));
}

function isRadiusSamplerPreset(value: string): value is RadiusSamplerPreset {
  return (
    value === 'grow' || value === 'uniform' || value === 'logUniform' || value === 'exponential'
  );
}

function isFinitePoint(point: Vec2): boolean {
  return Number.isFinite(point.x) && Number.isFinite(point.y);
}
