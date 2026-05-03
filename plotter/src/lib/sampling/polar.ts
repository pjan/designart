import type { Rect, Vec2 } from '$lib/geometry';
import type {
  BoundsOptions,
  CountOptions,
  GridAlignment,
  LatticeKind,
  SamplingRuntime,
  SpiralHandedness,
} from './types.ts';
import { assertNonNegativeFinite, assertPositiveFinite, inBounds } from './types.ts';

export interface ConcentricRingPointsOptions {
  readonly center: Vec2;
  readonly radii: readonly number[];
  readonly pointsPerRing?: number | 'densityProportional';
  readonly angleStep?: number;
  readonly angleOffset?: number;
  readonly offsetAlternateRings?: boolean;
  readonly jitter?: number;
  readonly bounds?: Rect;
}

export interface EqualAreaRingOptions {
  readonly center: Vec2;
  readonly minRadius: number;
  readonly maxRadius: number;
  readonly ringCount: number;
}

export interface PolarGridPointsOptions {
  readonly center: Vec2;
  readonly radialStep: number;
  readonly angularStep: number;
  readonly minRadius?: number;
  readonly maxRadius?: number;
  readonly offsetAlternateRings?: boolean;
  readonly jitter?: number;
  readonly bounds?: Rect;
}

export interface SpiralPointsOptions {
  readonly center: Vec2;
  readonly turns: number;
  readonly pointsPerTurn?: number;
  readonly radiusStart?: number;
  readonly radiusEnd?: number;
  readonly handedness?: SpiralHandedness;
  readonly bounds?: Rect;
}

export interface LatticePointsOptions extends BoundsOptions, Partial<CountOptions> {
  readonly kind: LatticeKind;
  readonly spacing: number;
  readonly shiftFraction?: number;
  readonly jitterSigma?: number;
  readonly alignment?: GridAlignment;
}

const TWO_PI = Math.PI * 2;

function indexed<T>(items: readonly T[], index: number, label: string): T {
  const item = items[index];
  if (!item) throw new Error(`${label} at index ${index} is missing`);
  return item;
}

function requireRuntime(runtime: SamplingRuntime | undefined, message: string): SamplingRuntime {
  if (!runtime) throw new Error(message);
  return runtime;
}

function jitteredPolarPoint(
  center: Vec2,
  radius: number,
  angle: number,
  jitter: number,
  runtime: SamplingRuntime | undefined,
): Vec2 {
  if (jitter > 0) {
    const resolved = requireRuntime(runtime, 'polar jitter requires an rng runtime');
    radius += (resolved.rng.next() * 2 - 1) * jitter;
    angle += (resolved.rng.next() * 2 - 1) * (radius === 0 ? 0 : jitter / Math.max(1e-9, Math.abs(radius)));
  }
  return { x: center.x + Math.cos(angle) * radius, y: center.y + Math.sin(angle) * radius };
}

function maybePush(points: Vec2[], point: Vec2, bounds?: Rect): void {
  if (!bounds || inBounds(point, bounds)) points.push(point);
}

export function concentricRingPoints(
  options: ConcentricRingPointsOptions,
  runtime?: SamplingRuntime,
): Vec2[] {
  if (options.radii.length === 0) return [];
  for (const radius of options.radii) assertNonNegativeFinite(radius, 'radius');
  const jitter = options.jitter ?? 0;
  if (jitter > 0) requireRuntime(runtime, 'concentricRingPoints jitter requires an rng runtime');
  const points: Vec2[] = [];
  const firstRadius = indexed(options.radii, 0, 'ring radius');
  const baseSpacing = options.angleStep
    ? Math.max(1e-9, firstRadius * options.angleStep)
    : Math.max(1e-9, TWO_PI * Math.max(firstRadius, 1) / 8);

  for (let ring = 0; ring < options.radii.length; ring++) {
    const radius = indexed(options.radii, ring, 'ring radius');
    let count: number;
    if (options.angleStep !== undefined) count = Math.max(1, Math.floor(TWO_PI / options.angleStep));
    else if (options.pointsPerRing === 'densityProportional') count = Math.max(3, Math.round(TWO_PI * radius / baseSpacing));
    else count = Math.max(1, Math.floor(options.pointsPerRing ?? 8));
    const step = TWO_PI / count;
    const offset = (options.angleOffset ?? 0) + (options.offsetAlternateRings && ring % 2 === 1 ? step / 2 : 0);
    for (let index = 0; index < count; index++) {
      maybePush(points, jitteredPolarPoint(options.center, radius, offset + index * step, jitter, runtime), options.bounds);
    }
  }
  return points;
}

export function equalAreaRadii(options: EqualAreaRingOptions): number[] {
  assertNonNegativeFinite(options.minRadius, 'minRadius');
  assertPositiveFinite(options.maxRadius, 'maxRadius');
  if (options.minRadius >= options.maxRadius) throw new Error('minRadius must be less than maxRadius');
  const ringCount = Math.floor(options.ringCount);
  if (ringCount <= 0) throw new Error('ringCount must be greater than 0');
  const minSq = options.minRadius * options.minRadius;
  const maxSq = options.maxRadius * options.maxRadius;
  return Array.from({ length: ringCount }, (_, index) =>
    Math.sqrt(minSq + ((index + 1) * (maxSq - minSq)) / ringCount),
  );
}

export function polarGridPoints(
  options: PolarGridPointsOptions,
  runtime?: SamplingRuntime,
): Vec2[] {
  assertPositiveFinite(options.radialStep, 'radialStep');
  assertPositiveFinite(options.angularStep, 'angularStep');
  const jitter = options.jitter ?? 0;
  if (jitter > 0) requireRuntime(runtime, 'polarGridPoints jitter requires an rng runtime');
  const minRadius = options.minRadius ?? options.radialStep;
  const maxRadius = options.maxRadius ?? (options.bounds
    ? Math.min(options.bounds.width, options.bounds.height) / 2
    : undefined);
  if (maxRadius === undefined) throw new Error('polarGridPoints requires maxRadius when bounds are not provided');
  assertNonNegativeFinite(minRadius, 'minRadius');
  assertNonNegativeFinite(maxRadius, 'maxRadius');
  const points: Vec2[] = [];
  let ring = 0;
  for (let radius = minRadius; radius <= maxRadius + 1e-9; radius += options.radialStep) {
    if (radius === 0) {
      maybePush(points, jitteredPolarPoint(options.center, radius, 0, jitter, runtime), options.bounds);
      ring++;
      continue;
    }
    const offset = options.offsetAlternateRings && ring % 2 === 1 ? options.angularStep / 2 : 0;
    for (let angle = offset; angle < TWO_PI - 1e-9; angle += options.angularStep) {
      maybePush(points, jitteredPolarPoint(options.center, radius, angle, jitter, runtime), options.bounds);
    }
    ring++;
  }
  return points;
}

export function spiralPoints(options: SpiralPointsOptions): Vec2[] {
  assertPositiveFinite(options.turns, 'turns');
  const pointsPerTurn = Math.floor(options.pointsPerTurn ?? 32);
  if (pointsPerTurn <= 0) throw new Error('pointsPerTurn must be greater than 0');
  const radiusStart = options.radiusStart ?? 0;
  const radiusEnd = options.radiusEnd ?? options.turns * pointsPerTurn;
  assertNonNegativeFinite(radiusStart, 'radiusStart');
  assertNonNegativeFinite(radiusEnd, 'radiusEnd');
  const count = Math.max(1, Math.floor(options.turns * pointsPerTurn));
  const sign = options.handedness === 'cw' ? -1 : 1;
  const points: Vec2[] = [];
  for (let index = 0; index < count; index++) {
    const t = count === 1 ? 0 : index / (count - 1);
    const theta = sign * t * options.turns * TWO_PI;
    const radius = radiusStart + (radiusEnd - radiusStart) * t;
    maybePush(points, {
      x: options.center.x + Math.cos(theta) * radius,
      y: options.center.y + Math.sin(theta) * radius,
    }, options.bounds);
  }
  return points;
}

function gaussian(runtime: SamplingRuntime): number {
  const u1 = Math.max(1e-9, runtime.rng.next());
  const u2 = runtime.rng.next();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(TWO_PI * u2);
}

function rotateAround(point: Vec2, center: Vec2, angle: number): Vec2 {
  const dx = point.x - center.x;
  const dy = point.y - center.y;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return { x: center.x + dx * c - dy * s, y: center.y + dx * s + dy * c };
}

export function latticePoints(options: LatticePointsOptions, runtime?: SamplingRuntime): Vec2[] {
  assertPositiveFinite(options.spacing, 'spacing');
  const jitterSigma = options.jitterSigma ?? 0;
  if (jitterSigma > 0) requireRuntime(runtime, 'latticePoints jitter requires an rng runtime');
  const center = {
    x: options.bounds.x + options.bounds.width / 2,
    y: options.bounds.y + options.bounds.height / 2,
  };
  const angle = !options.alignment || options.alignment.mode === 'canvas' ? 0 : options.alignment.angle;
  const diagonal = Math.hypot(options.bounds.width, options.bounds.height);
  const rowStep = options.kind === 'square' || options.kind === 'shiftedRows'
    ? options.spacing
    : options.spacing * Math.sqrt(3) / 2;
  const oddShift = options.kind === 'square' ? 0 : (options.shiftFraction ?? 0.5) * options.spacing;
  const points: Vec2[] = [];
  let row = 0;

  for (let y = center.y - diagonal / 2; y <= center.y + diagonal / 2; y += rowStep) {
    const offset = row % 2 === 1 ? oddShift : 0;
    for (let x = center.x - diagonal / 2 + offset; x <= center.x + diagonal / 2; x += options.spacing) {
      const jittered = {
        x: x + (runtime ? gaussian(runtime) * jitterSigma : 0),
        y: y + (runtime ? gaussian(runtime) * jitterSigma : 0),
      };
      const point = rotateAround(jittered, center, angle);
      if (inBounds(point, options.bounds)) {
        points.push(point);
        if (options.count !== undefined && points.length >= options.count) return points;
      }
    }
    row++;
  }

  return points;
}
