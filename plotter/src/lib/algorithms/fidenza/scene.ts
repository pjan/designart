import {
  aabbForSegment,
  distSegmentToSegmentXY,
  segmentsProperlyIntersectXY,
} from '$lib/geometry';
import { createRandomRoot, type RandomStream } from '$lib/random';
import {
  phyllotaxisPoints,
  poissonDiskPoints,
  randomPointsInRect,
} from '$lib/sampling';
import { createSimplexNoise3D, scalarFieldFromSampler } from '$lib/scalarfield';
import { polylineLength as measurePolylineLength } from '$lib/paths';
import {
  ribbonSafeInset,
  ribbonSafeBounds,
  createSegmentRanges,
  type SegmentRange,
  type SegmentRangeMode,
} from '$lib/ribbons';
import {
  buildLayeredFn,
  buildField,
  sampleField,
  applySymmetry,
  applyIntegrationModifiers,
  defaultIntegrationModifiers,
  SpatialHash,
  FIELD_TYPE_FLAGS,
  type FieldEvalContext,
  type ComputedField,
} from '$lib/flowfield';
import {
  getFidenzaPalette,
  buildLuxeDerivedPalette,
  pickPaletteColor,
  hslToCss,
  type FidenzaPalette,
  type FidenzaHslColor,
} from './palettes.ts';
import { FIDENZA_RANDOM_STREAMS } from './random-streams.ts';
import {
  type FidenzaParams,
  type FidenzaRenderMode,
  type FieldType,
  type FieldLayer,
  type TextureType,
} from './params.ts';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface Point {
  x: number;
  y: number;
}

export interface SoftShapeLineSpec {
  t: number;
  tStart: number;
  tEnd: number;
}

/** Arc-length parameterised segment boundary, t ∈ [0, 1] of the top-edge length. */
export interface ArcLengthBoundary {
  tStart: number;
  tEnd: number;
}

export interface FidenzaCurve {
  id: number;
  points: Point[];
  width: number;
  segmentRanges: SegmentRange[];
  /** Pre-resolved CSS color strings, one per segment range. */
  segmentColors: string[];
  /**
   * Present only for `superBlocks` mode. Parallel to `segmentColors`.
   * Boundaries are arc-length fractions [0, 1] along the top ribbon edge.
   * Renderer uses these instead of `segmentRanges` to produce the original's
   * slanted segment cuts (outer/inner edges have different arc lengths).
   */
  arcLengthBoundaries?: ArcLengthBoundary[];
  /**
   * Base fill colour for the full ribbon in `superBlocks` mode.
   * Drawn first so the centre body (gap between forward/backward passes)
   * shows a distinct palette colour rather than the canvas background.
   */
  arcLengthBaseColor?: string;
}

export interface FidenzaRenderConfig {
  renderMode: FidenzaRenderMode;
  /** Canvas background colour — used as the base ribbon fill in arc-length modes. */
  background: string;
  canvasWidth: number;
  stepLength: number;
  borderWidth: number;
  edgeStrokeWeight: number;
  edgeStrokeOpacity: number;
  boilAmount: number;
  texture: TextureType;
  brushDensity: number;
  brushNoise: number;
  brushOpacity: number;
  brushSpanJitter: number;
  brushBoil: number;
  angleDivisor: number;
}

export interface FidenzaScene {
  canvasWidth: number;
  canvasHeight: number;
  /** CSS color string for p.background() and border fill. */
  background: string;
  curves: FidenzaCurve[];
  renderConfig: FidenzaRenderConfig;
}

// ─── Shared math helpers ──────────────────────────────────────────────────────

/**
 * Returns the shortest angular distance between two angles, in [0, π].
 * Inputs are expected from Math.atan2 (-π, π], so their difference is at most 2π.
 */
export function normalizedAngleDiff(a: number, b: number): number {
  const d = Math.abs(a - b);
  return d > Math.PI ? Math.PI * 2 - d : d;
}

/**
 * Trims sharp end-turns then applies a 5-point weighted average smooth.
 * Exported so both scene.ts (segmentation) and engine.ts (rendering) work in
 * the same point space — preventing index mismatches at segment boundaries.
 */
export function smoothedPoints(rawPoints: Point[]): Point[] {
  let pts = rawPoints;
  if (pts.length < 5) return pts;

  const segAngle = (i: number): number => {
    const a = pts[i];
    const b = pts[i + 1];
    if (!a || !b) return 0;
    return Math.atan2(b.y - a.y, b.x - a.x);
  };

  const TRIM_THRESH = Math.PI / 4;
  let start = 0;
  let end = pts.length - 1;
  while (start + 2 < end && normalizedAngleDiff(segAngle(start), segAngle(start + 1)) > TRIM_THRESH) start++;
  while (end - 2 > start && normalizedAngleDiff(segAngle(end - 2), segAngle(end - 1)) > TRIM_THRESH) end--;

  pts = pts.slice(start, end + 1);
  if (pts.length < 3) return pts;

  const clamp = (i: number): Point => pts[Math.max(0, Math.min(pts.length - 1, i))] ?? { x: 0, y: 0 };
  return pts.map((_, i) => ({
    x: (clamp(i - 2).x + clamp(i - 1).x * 2 + clamp(i).x * 3 + clamp(i + 1).x * 2 + clamp(i + 2).x) / 9,
    y: (clamp(i - 2).y + clamp(i - 1).y * 2 + clamp(i).y * 3 + clamp(i + 1).y * 2 + clamp(i + 2).y) / 9,
  }));
}

// Internal types — not exported

interface Segment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  width: number;
  curveId: number;
  segIndex?: number;
  growDir?: number;
}

interface GrowingCurve {
  id: number;
  points: Point[];
  width: number;
  segCounter: number;
  alive: boolean;
}

// ─── Geometry helpers ─────────────────────────────────────────────────────────

export function skewedRandomWith(rnd: () => number, skew: number): number {
  const exponent = Math.pow(11, -skew);
  return Math.pow(rnd(), exponent);
}

export function curveSafeInset(
  borderWidth: number,
  marginInset: number,
  edgeBleed: number,
  stepLength: number,
  curveWidth: number,
): number {
  return ribbonSafeInset({ borderWidth, marginInset, edgeBleed, stepLength, width: curveWidth });
}

export function curveSafeBounds(params: {
  canvasWidth: number;
  canvasHeight: number;
  borderWidth: number;
  marginInset: number;
  edgeBleed: number;
  stepLength: number;
  curveWidth: number;
}): { minX: number; maxX: number; minY: number; maxY: number } {
  const bounds = ribbonSafeBounds({
    canvasWidth: params.canvasWidth,
    canvasHeight: params.canvasHeight,
    borderWidth: params.borderWidth,
    marginInset: params.marginInset,
    edgeBleed: params.edgeBleed,
    stepLength: params.stepLength,
    width: params.curveWidth,
  });
  return { minX: bounds.minX, maxX: bounds.maxX, minY: bounds.minY, maxY: bounds.maxY };
}

function deterministicUnit(seed: number): number {
  const raw = Math.sin(seed * 12.9898 + 78.233) * 43758.5453123;
  return raw - Math.floor(raw);
}

function deterministicGaussian(seed: number, mean = 0, stdDev = 1): number {
  const u1 = Math.max(1e-9, deterministicUnit(seed + 17));
  const u2 = deterministicUnit(seed + 29);
  const mag = Math.sqrt(-2 * Math.log(u1));
  return mean + stdDev * mag * Math.cos(Math.PI * 2 * u2);
}

export function createSoftShapeLineSpecs(params: {
  halfWidth: number;
  curveLength: number;
  canvasWidth: number;
  density: number;
  spanJitter: number;
  seed: number;
}): SoftShapeLineSpec[] {
  const { halfWidth, curveLength, canvasWidth, density, spanJitter, seed } = params;
  // Original: numLines = floor(hw / w(4e-4)) where w(x) = canvasWidth * x.
  // density multiplies as a user-controlled scalar on top of the base count.
  const lineSpacing = canvasWidth * 0.0004;
  const count = Math.max(1, Math.floor((halfWidth / Math.max(0.1, lineSpacing)) * density));
  const spreadBase = Math.max(0.002, 0.013 * (1 - curveLength / Math.max(1, canvasWidth)));
  const spread = spreadBase * Math.max(0.1, spanJitter * 12);
  const specs: SoftShapeLineSpec[] = [];
  for (let i = 0; i < count; i++) {
    const t = count === 0 ? 0.5 : i / count;
    specs.push({
      t,
      tStart: deterministicGaussian(seed + i * 17, 2 * spread, spread),
      tEnd: deterministicGaussian(seed + i * 17 + 1, 1 - 2 * spread, spread),
    });
  }
  return specs;
}

// ─── Color helpers ────────────────────────────────────────────────────────────

export function captureColorSamples(palette: FidenzaPalette, rnd: () => number): number[] {
  if (palette.pickColorFn) {
    const samples: number[] = [];
    palette.pickColorFn(() => { const v = rnd(); samples.push(v); return v; });
    return samples;
  }
  return [rnd()];
}

export function resolveColorFromSamples(
  palette: FidenzaPalette,
  samples: readonly number[],
  bgHsl: FidenzaHslColor | null = null,
  curveWidthPx = 0,
  outlined = false,
): string {
  let index = 0;
  const replayRnd = () => samples[index++] ?? 0;
  const hsl = pickPaletteColor(palette, replayRnd, bgHsl, curveWidthPx, outlined);
  return hslToCss(hsl);
}

// ─── Flow field ───────────────────────────────────────────────────────────────

function makeFieldCtx(
  params: Readonly<FidenzaParams>,
  noiseSeed: string | number,
): FieldEvalContext {
  const noise3D = createSimplexNoise3D(noiseSeed);
  return {
    canvasW: params.shape.canvasWidth,
    canvasH: params.shape.canvasHeight,
    scalar: scalarFieldFromSampler(
      // Normalise Simplex [-1, 1] → [0, 1] to match the p5 Perlin noise range.
      (x, y = 0, z = 0) => (noise3D(x, y, z) + 1) * 0.5,
      { kind: 'noise', rangeKind: 'unit', label: 'fidenza.simplex' },
    ),
    dist: (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1),
  };
}

function buildFlowField(params: Readonly<FidenzaParams>, noiseSeed: string | number): ComputedField {
  const ctx = makeFieldCtx(params, noiseSeed);
  const layeredFn = buildLayeredFn(params.shape.fieldLayers as FieldLayer[], ctx);
  const field = buildField(layeredFn, params.shape.canvasWidth, params.shape.canvasHeight, 5);
  if (params.shape.symmetryMode !== 'none') applySymmetry(field, params.shape.symmetryMode);
  return field;
}

function getFlowAngle(
  x: number,
  y: number,
  field: ComputedField,
  angleDivisor: number,
  stepLength: number,
): number {
  const { angle, speed } = sampleField(field, x, y);
  const modifiers = { ...defaultIntegrationModifiers(), quantizeSteps: angleDivisor };
  return applyIntegrationModifiers(angle, speed, stepLength, modifiers, 0).angle;
}

// ─── Bounds ───────────────────────────────────────────────────────────────────

function isPointInsideSafeBounds(pt: Point, curveWidth: number, params: Readonly<FidenzaParams>): boolean {
  const bounds = curveSafeBounds({
    canvasWidth: params.shape.canvasWidth,
    canvasHeight: params.shape.canvasHeight,
    borderWidth: params.shape.borderWidth,
    marginInset: params.shape.marginInset,
    edgeBleed: params.shape.edgeBleed,
    stepLength: params.shape.stepLength,
    curveWidth,
  });
  return pt.x >= bounds.minX && pt.x <= bounds.maxX && pt.y >= bounds.minY && pt.y <= bounds.maxY;
}

function isPointNearSafeBoundary(pt: Point, curveWidth: number, params: Readonly<FidenzaParams>): boolean {
  const inset = curveSafeInset(
    params.shape.borderWidth,
    params.shape.marginInset,
    params.shape.edgeBleed,
    params.shape.stepLength,
    curveWidth,
  );
  return (
    pt.x <= inset ||
    pt.x >= params.shape.canvasWidth - inset ||
    pt.y <= inset ||
    pt.y >= params.shape.canvasHeight - inset
  );
}

// ─── Field coherence ──────────────────────────────────────────────────────────

function fieldHasNoSingularities(params: Readonly<FidenzaParams>): boolean {
  return params.shape.fieldLayers.every(
    (l) => FIELD_TYPE_FLAGS[l.type as FieldType]?.noSingularities === true,
  );
}

function isFieldCoherent(
  x: number,
  y: number,
  field: ComputedField,
  params: Readonly<FidenzaParams>,
): boolean {
  const { stepLength } = params.shape; const { angleDivisor } = params.rendering;
  const center = getFlowAngle(x, y, field, angleDivisor, stepLength);
  const r = stepLength * 2;
  for (const [dx, dy] of [[r, 0], [-r, 0], [0, r], [0, -r]] as const) {
    const s = getFlowAngle(x + dx, y + dy, field, angleDivisor, stepLength);
    if (normalizedAngleDiff(s, center) > Math.PI / 2) return false;
  }
  return true;
}

function isFieldCoherentDeep(
  x: number,
  y: number,
  field: ComputedField,
  params: Readonly<FidenzaParams>,
): boolean {
  const { stepLength } = params.shape; const { angleDivisor } = params.rendering;
  const center = getFlowAngle(x, y, field, angleDivisor, stepLength);
  for (const r of [stepLength, stepLength * 3, stepLength * 6]) {
    for (const [dx, dy] of [[r, 0], [-r, 0], [0, r], [0, -r]] as const) {
      const s = getFlowAngle(x + dx, y + dy, field, angleDivisor, stepLength);
      let diff = Math.abs(s - center);
      if (diff > Math.PI) diff = Math.PI * 2 - diff;
      if (diff > Math.PI / 2) return false;
    }
  }
  return true;
}

// ─── Collision ────────────────────────────────────────────────────────────────

function insertSpatialSegment(hash: SpatialHash<Segment>, segment: Segment): void {
  hash.insert(segment, aabbForSegment(segment.x1, segment.y1, segment.x2, segment.y2, segment.width / 2));
}

function checkCollision(
  newSeg: Segment,
  hash: SpatialHash<Segment>,
  curveId: number,
  params: Readonly<FidenzaParams>,
): boolean {
  if (params.shape.collisionMode === 'anywhereGoes') return false;

  const { stepLength, collisionMargin, collisionMode } = params.shape;
  const queryRadius = stepLength + newSeg.width / 2 + collisionMargin + hash.cellSize;
  const midX = (newSeg.x1 + newSeg.x2) / 2;
  const midY = (newSeg.y1 + newSeg.y2) / 2;
  const nearby = hash.queryCandidates(midX, midY, queryRadius);

  for (const other of nearby) {
    if (other.curveId === curveId) {
      const gap = Math.abs((newSeg.segIndex ?? 0) - (other.segIndex ?? 0));
      const minGap = Math.max(20, Math.ceil(newSeg.width / stepLength) + 10);
      if (gap < minGap) {
        if (newSeg.growDir !== undefined && other.growDir !== undefined) {
          if (normalizedAngleDiff(newSeg.growDir, other.growDir) < Math.PI / 2) continue;
        } else {
          continue;
        }
      }
    }

    const dist = segmentsProperlyIntersectXY(
      newSeg.x1, newSeg.y1, newSeg.x2, newSeg.y2,
      other.x1, other.y1, other.x2, other.y2,
    )
      ? 0
      : distSegmentToSegmentXY(
          newSeg.x1, newSeg.y1, newSeg.x2, newSeg.y2,
          other.x1, other.y1, other.x2, other.y2,
        );

    const adx = newSeg.x2 - newSeg.x1;
    const ady = newSeg.y2 - newSeg.y1;
    const bdx = other.x2 - other.x1;
    const bdy = other.y2 - other.y1;
    const alen = Math.sqrt(adx * adx + ady * ady) || 1;
    const blen = Math.sqrt(bdx * bdx + bdy * bdy) || 1;
    const dotDir = Math.abs((adx * bdx + ady * bdy) / (alen * blen));
    const crossFactor = 1 - dotDir;
    const hw1 = newSeg.width / 2;
    const hw2 = other.width / 2;
    const effectiveMargin = collisionMode === 'relaxed' ? 0 : collisionMargin;
    const minDist = effectiveMargin + hw1 + hw2 + crossFactor * Math.max(hw1, hw2) * 0.5;
    if (dist < minDist) return true;
  }
  return false;
}

// ─── Curve growth ─────────────────────────────────────────────────────────────

function growForward(
  curve: GrowingCurve,
  field: ComputedField,
  hash: SpatialHash<Segment>,
  params: Readonly<FidenzaParams>,
): boolean {
  if (!curve.alive) return false;

  const { stepLength } = params.shape; const { angleDivisor } = params.rendering;
  const last = curve.points[curve.points.length - 1];
  if (!last) return false;
  const angle = getFlowAngle(last.x, last.y, field, angleDivisor, stepLength);
  const nx = last.x + Math.cos(angle) * stepLength;
  const ny = last.y + Math.sin(angle) * stepLength;

  if (!isPointInsideSafeBounds({ x: nx, y: ny }, curve.width, params)) {
    curve.alive = false;
    return false;
  }

  if (!fieldHasNoSingularities(params) && !isFieldCoherent(nx, ny, field, params)) {
    curve.alive = false;
    return false;
  }

  {
    const travelAngle = Math.atan2(ny - last.y, nx - last.x);
    const fieldAtNew = getFlowAngle(nx, ny, field, angleDivisor, stepLength);
    if (normalizedAngleDiff(travelAngle, fieldAtNew) > Math.PI / 2) { curve.alive = false; return false; }
  }

  if (curve.points.length >= 2) {
    const prev = curve.points[curve.points.length - 2];
    if (!prev) return false;
    const prevAngle = Math.atan2(last.y - prev.y, last.x - prev.x);
    const newAngle = Math.atan2(ny - last.y, nx - last.x);
    const diff = normalizedAngleDiff(newAngle, prevAngle);
    if (diff > Math.PI / 2) { curve.alive = false; return false; }
    if (diff > 0.001 && stepLength / diff < curve.width / 2) {
      curve.alive = false;
      return false;
    }
  }

  const newSeg: Segment = {
    x1: last.x, y1: last.y, x2: nx, y2: ny,
    width: curve.width, curveId: curve.id,
    segIndex: curve.segCounter,
    growDir: Math.atan2(ny - last.y, nx - last.x),
  };

  if (checkCollision(newSeg, hash, curve.id, params)) { curve.alive = false; return false; }

  curve.points.push({ x: nx, y: ny });
  curve.segCounter++;
  insertSpatialSegment(hash, newSeg);
  return true;
}

function growBackward(
  curve: GrowingCurve,
  field: ComputedField,
  hash: SpatialHash<Segment>,
  params: Readonly<FidenzaParams>,
): boolean {
  if (!curve.alive) return false;

  const { stepLength } = params.shape; const { angleDivisor } = params.rendering;
  const first = curve.points[0];
  if (!first) return false;
  const angle = getFlowAngle(first.x, first.y, field, angleDivisor, stepLength);
  const nx = first.x - Math.cos(angle) * stepLength;
  const ny = first.y - Math.sin(angle) * stepLength;

  if (!isPointInsideSafeBounds({ x: nx, y: ny }, curve.width, params)) {
    curve.alive = false;
    return false;
  }

  if (!fieldHasNoSingularities(params) && !isFieldCoherent(nx, ny, field, params)) {
    curve.alive = false;
    return false;
  }

  {
    const fieldAtNew = getFlowAngle(nx, ny, field, angleDivisor, stepLength);
    const forwardAngle = Math.atan2(first.y - ny, first.x - nx);
    if (normalizedAngleDiff(fieldAtNew, forwardAngle) > Math.PI / 2) { curve.alive = false; return false; }
  }

  if (curve.points.length >= 2) {
    const second = curve.points[1];
    if (!second) return false;
    const prevAngle = Math.atan2(second.y - first.y, second.x - first.x);
    const newAngle = Math.atan2(first.y - ny, first.x - nx);
    const diff = normalizedAngleDiff(newAngle, prevAngle);
    if (diff > Math.PI / 2) { curve.alive = false; return false; }
    if (diff > 0.001 && stepLength / diff < curve.width / 2) {
      curve.alive = false;
      return false;
    }
  }

  curve.segCounter--;
  const newSeg: Segment = {
    x1: nx, y1: ny, x2: first.x, y2: first.y,
    width: curve.width, curveId: curve.id,
    segIndex: curve.segCounter,
    growDir: Math.atan2(first.y - ny, first.x - nx),
  };

  if (checkCollision(newSeg, hash, curve.id, params)) { curve.alive = false; return false; }

  curve.points.unshift({ x: nx, y: ny });
  insertSpatialSegment(hash, newSeg);
  return true;
}

function testGrow(
  startX: number,
  startY: number,
  curveWidth: number,
  curveId: number,
  field: ComputedField,
  hash: SpatialHash<Segment>,
  params: Readonly<FidenzaParams>,
): boolean {
  if (!fieldHasNoSingularities(params) && !isFieldCoherentDeep(startX, startY, field, params)) {
    return false;
  }

  const { stepLength, minCurveLength } = params.shape;
  const { angleDivisor } = params.rendering;
  const points: Point[] = [{ x: startX, y: startY }];

  for (let step = 0; step < minCurveLength; step++) {
    const last = points[points.length - 1];
    if (!last) return false;
    const angle = getFlowAngle(last.x, last.y, field, angleDivisor, stepLength);
    const nx = last.x + Math.cos(angle) * stepLength;
    const ny = last.y + Math.sin(angle) * stepLength;

    if (!isPointInsideSafeBounds({ x: nx, y: ny }, curveWidth, params)) return false;

    if (points.length >= 2) {
      const prev = points[points.length - 2];
      if (!prev) return false;
      const prevAngle = Math.atan2(last.y - prev.y, last.x - prev.x);
      const newAngle = Math.atan2(ny - last.y, nx - last.x);
      if (normalizedAngleDiff(newAngle, prevAngle) > Math.PI * 0.7) return false;
    }

    const seg: Segment = {
      x1: last.x, y1: last.y, x2: nx, y2: ny,
      width: curveWidth, curveId,
    };
    if (checkCollision(seg, hash, curveId, params)) return false;

    points.push({ x: nx, y: ny });
  }
  return true;
}

// ─── Curve generation ─────────────────────────────────────────────────────────

interface SpawnContext {
  bounds: { x: number; y: number; width: number; height: number };
  cw: number;
  gridSpacing: number;
  jitterSigma: number;
  candidateCount: number;
  rng: RandomStream;
}

type SpawnStrategy = (ctx: SpawnContext) => Point[];

const SPAWN_STRATEGIES: Record<FidenzaParams['shape']['spawnMode'], SpawnStrategy> = {
  grid: ({ bounds, cw, gridSpacing, jitterSigma, rng }) => {
    const xStep = cw * gridSpacing;
    const yStep = xStep * 2; // ~2:1 rectangular grid matching original
    const sigma = cw * jitterSigma;
    const gaussian = () => {
      const u1 = Math.max(1e-9, rng.next());
      return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * rng.next());
    };
    const pts: Point[] = [];
    for (let y = bounds.y; y <= bounds.y + bounds.height; y += yStep) {
      for (let x = bounds.x; x <= bounds.x + bounds.width; x += xStep) {
        pts.push({ x: x + (sigma > 0 ? gaussian() * sigma : 0), y: y + (sigma > 0 ? gaussian() * sigma : 0) });
      }
    }
    return pts;
  },
  poisson: ({ bounds, cw, gridSpacing, candidateCount, rng }) => {
    const spacing = cw * gridSpacing * 2.5;
    const result = poissonDiskPoints({ bounds, spacing, count: candidateCount }, { rng });
    return result.points.map(p => ({ x: p.x, y: p.y }));
  },
  phyllotaxis: ({ bounds, candidateCount }) => {
    const center = { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 };
    const radius = Math.max(bounds.width, bounds.height) * 0.5;
    return phyllotaxisPoints({ bounds, count: candidateCount, center, radius });
  },
  random: ({ bounds, candidateCount, rng }) =>
    randomPointsInRect({ bounds, count: candidateCount }, { rng }),
};

function buildSpawnCandidates(
  params: Readonly<FidenzaParams>,
  rng: RandomStream,
): Point[] {
  const { canvasWidth: cw, canvasHeight: ch, spawnGridSpacing, spawnJitterSigma } = params.shape;
  const overflow = 0.2;
  const bounds = { x: -cw * overflow, y: -ch * overflow, width: cw * (1 + 2 * overflow), height: ch * (1 + 2 * overflow) };
  const candidateCount = Math.round((bounds.width * bounds.height) / Math.pow(cw * spawnGridSpacing * 2, 2));

  const pts = SPAWN_STRATEGIES[params.shape.spawnMode]({
    bounds, cw, gridSpacing: spawnGridSpacing, jitterSigma: spawnJitterSigma, candidateCount, rng,
  });

  return rng.mutateShuffle(pts);
}

function generateCurves(
  params: Readonly<FidenzaParams>,
  shapeWidthRng: RandomStream,
  shapeSpawnRng: RandomStream,
  field: ComputedField,
): GrowingCurve[] {
  const curves: GrowingCurve[] = [];
  const hash = new SpatialHash<Segment>(
    150,
    Math.max(params.shape.canvasWidth, params.shape.canvasHeight),
    Math.max(params.shape.canvasWidth, params.shape.canvasHeight),
  );

  const nextFrom = (rng: RandomStream) => () => rng.next();
  const randomWidth = (): number => {
    if (params.shape.uniformWidth) return params.shape.uniformWidthValue;
    const t = skewedRandomWith(nextFrom(shapeWidthRng), params.shape.widthSkew);
    return params.shape.minWidth + t * (params.shape.maxWidth - params.shape.minWidth);
  };

  // Pre-generate a shuffled jittered grid of spawn candidates, matching the
  // original's stratified coverage approach.
  const spawnCandidates = buildSpawnCandidates(params, shapeSpawnRng);
  let candidateIndex = 0;

  let curveId = 0;
  let consecutiveFailures = 0;
  const startTime = Date.now();

  while (consecutiveFailures < params.shape.maxSpawnAttempts) {
    if (Date.now() - startTime > params.shape.maxGenerationTime) break;
    if (candidateIndex >= spawnCandidates.length) break;

    const w = randomWidth();
    const bounds = curveSafeBounds({
      canvasWidth: params.shape.canvasWidth,
      canvasHeight: params.shape.canvasHeight,
      borderWidth: params.shape.borderWidth,
      marginInset: params.shape.marginInset,
      edgeBleed: params.shape.edgeBleed,
      stepLength: params.shape.stepLength,
      curveWidth: w,
    });

    if (bounds.minX >= bounds.maxX || bounds.minY >= bounds.maxY) break;

    // Pick next candidate from the pre-generated grid.
    const candidate = spawnCandidates[candidateIndex++];
    if (!candidate) continue;
    const x = Math.max(bounds.minX, Math.min(bounds.maxX, candidate.x));
    const y = Math.max(bounds.minY, Math.min(bounds.maxY, candidate.y));

    if (!testGrow(x, y, w, curveId, field, hash, params)) {
      consecutiveFailures++;
      continue;
    }

    const curve: GrowingCurve = { id: curveId, points: [{ x, y }], width: w, segCounter: 0, alive: true };

    for (let step = 0; step < params.shape.maxSteps; step++) {
      if (!growForward(curve, field, hash, params)) break;
    }

    if (params.shape.growthMode !== 'forward') {
      curve.alive = true;
      for (let step = 0; step < params.shape.maxSteps; step++) {
        if (!growBackward(curve, field, hash, params)) break;
      }
    }

    const firstPt = curve.points[0];
    const lastPt = curve.points[curve.points.length - 1];
    const touchesBorder =
      (firstPt !== undefined && isPointNearSafeBoundary(firstPt, curve.width, params)) ||
      (lastPt !== undefined && isPointNearSafeBoundary(lastPt, curve.width, params));

    if (curve.points.length >= params.shape.minCurveLength || touchesBorder) {
      curves.push(curve);
    }

    curveId++;
    consecutiveFailures = 0;
  }

  return curves;
}

// ─── Segmentation ─────────────────────────────────────────────────────────────

interface SegmentData {
  segmentRanges: SegmentRange[];
  segmentColors: string[];
  arcLengthBoundaries?: ArcLengthBoundary[];
  arcLengthBaseColor?: string;
}

/**
 * Weighted segment count distribution matching the original Fidenza `numSegs()`:
 * wc([0,0.2, 1,0.1, 2,0.15, 4,0.4, 8,0.12, 16,0.03]) — heavily weighted toward 4.
 */
const SEGMENT_COUNT_DISTRIBUTION: ReadonlyArray<{ value: number; weight: number }> = [
  { value: 0,  weight: 0.20 },
  { value: 1,  weight: 0.10 },
  { value: 2,  weight: 0.15 },
  { value: 4,  weight: 0.40 },
  { value: 8,  weight: 0.12 },
  { value: 16, weight: 0.03 },
];

/**
 * Builds arc-length-parameterised segment boundaries.
 * Replicates the original Fidenza two-pass (forward from 0, backward from 1)
 * distribution that produces slanted segment cuts on curved ribbons.
 * Used by both `standard` and `superBlocks` modes.
 * When `segmentCountPerSide === 0`, draws from the original's weighted distribution
 * per curve — producing the organic variety of the original collection.
 */
function buildArcLengthBoundaries(
  segmentSpan: number,
  segmentSpanVariance: number,
  segmentCountPerSide: number,
  rng: RandomStream,
): ArcLengthBoundary[] {
  const rawSpan = segmentSpan * (1 + segmentSpanVariance * (rng.next() * 2 - 1));
  const f = Math.max(0.01, Math.min(0.49, rawSpan));

  // 0 = draw from original weighted distribution; otherwise use fixed value.
  const drawnCount = segmentCountPerSide === 0
    ? (rng.weighted(SEGMENT_COUNT_DISTRIBUTION) ?? 4)
    : segmentCountPerSide;
  const N = Math.min(drawnCount, Math.floor(0.5 / f));

  const boundaries: ArcLengthBoundary[] = [];
  for (let i = 0; i < N; i++) {
    boundaries.push({ tStart: i * f, tEnd: (i + 1) * f });
  }
  for (let i = 0; i < N; i++) {
    const tEnd = 1 - i * f;
    boundaries.push({ tStart: Math.max(0, tEnd - f), tEnd });
  }
  return boundaries;
}

/** Modes that use the arc-length boundary rendering path. */
const ARC_LENGTH_MODES = new Set(['standard']);

function buildSegmentation(
  curves: readonly FidenzaCurve[],
  params: Readonly<FidenzaParams>,
  palette: FidenzaPalette,
  bgHsl: FidenzaHslColor,
  segmentationRng: RandomStream,
  renderSamplesRng: RandomStream,
): SegmentData[] {
  const nextFrom = (rng: RandomStream) => () => rng.next();
  const outlined = params.rendering.renderMode === 'outline';
  const mode = params.segmentation.segmentMode;
  const isArcLength = ARC_LENGTH_MODES.has(mode);

  // For ribbons/overlays modes: segmentRanges are indexed against the smoothed
  // point array, so pass the smoothed length — fixes out-of-bounds indices.
  return curves.map((curve) => {
    const arcLengthBoundaries = isArcLength
      ? buildArcLengthBoundaries(
          params.segmentation.segmentSpan,
          params.segmentation.segmentSpanVariance,
          params.segmentation.segmentCountPerSide,
          segmentationRng,
        )
      : undefined;

    // 'overlays' maps to the ribbons library 'standard' mode; all other
    // non-arc-length modes pass through with their own name.
    const ribbonsMode = mode === 'overlays' ? 'standard' : mode;
    const smoothed = smoothedPoints(curve.points);
    // segmentCountPerSide=0 is the arc-length "use distribution" sentinel.
    // For the ribbons path, treat 0 as the original default of 3.
    const ribbonsSegmentCount = params.segmentation.segmentCountPerSide === 0
      ? 3
      : params.segmentation.segmentCountPerSide;
    const segmentRanges = isArcLength ? [] : createSegmentRanges({
      points: smoothed,
      pointCount: smoothed.length,
      width: curve.width,
      stepLength: params.shape.stepLength,
      segmentMode: ribbonsMode as SegmentRangeMode,
      segmentCountPerSide: ribbonsSegmentCount,
      segmentSpan: params.segmentation.segmentSpan,
      segmentSpanVariance: params.segmentation.segmentSpanVariance,
      centerBodyBias: params.segmentation.centerBodyBias,
      segmentSymmetry: params.segmentation.segmentSymmetry,
      chunkMinScale: params.segmentation.chunkMinScale,
      chunkMaxScale: params.segmentation.chunkMaxScale,
      chunkSkew: params.segmentation.chunkSkew,
      rnd: nextFrom(segmentationRng),
    });

    // Resolve colors eagerly — one per segment (arc-length or index-based).
    const colorCount = arcLengthBoundaries?.length ?? segmentRanges.length;
    const segmentColors = Array.from({ length: colorCount }, () => {
      const samples = captureColorSamples(palette, nextFrom(renderSamplesRng));
      return resolveColorFromSamples(palette, samples, bgHsl, curve.width, outlined);
    });

    // For superBlocks, generate one extra colour for the ribbon base body.
    const arcLengthBaseColor = arcLengthBoundaries
      ? resolveColorFromSamples(
          palette,
          captureColorSamples(palette, nextFrom(renderSamplesRng)),
          bgHsl,
          curve.width,
          outlined,
        )
      : undefined;

    return { segmentRanges, segmentColors, arcLengthBoundaries, arcLengthBaseColor };
  });
}

// ─── Entry point ──────────────────────────────────────────────────────────────

export function generateScene(
  params: Readonly<FidenzaParams>,
  onProgress?: (phase: string) => void,
): FidenzaScene {
  const shapeRoot = createRandomRoot(params.shape.seed, { algorithm: 'fidenza.shape' });
  const segmentationRoot = createRandomRoot(params.segmentation.seed, { algorithm: 'fidenza.segmentation' });
  const appearanceRoot = createRandomRoot(params.appearance.seed, { algorithm: 'fidenza.appearance' });

  const shapeWidthRng = shapeRoot.stream(FIDENZA_RANDOM_STREAMS.shapeWidth);
  const shapeSpawnRng = shapeRoot.stream(FIDENZA_RANDOM_STREAMS.shapeSpawn);
  const paletteRng = appearanceRoot.stream(FIDENZA_RANDOM_STREAMS.palette);
  const backgroundRng = appearanceRoot.stream(FIDENZA_RANDOM_STREAMS.background);
  const segmentationRng = segmentationRoot.stream(FIDENZA_RANDOM_STREAMS.segmentation);
  // renderSamples derives from appearanceRoot, matching the original engine.
  const renderSamplesRng = appearanceRoot.stream(FIDENZA_RANDOM_STREAMS.renderSamples);

  const nextFrom = (rng: RandomStream) => () => rng.next();

  const palette =
    params.appearance.paletteKey === 'luxeDerived'
      ? buildLuxeDerivedPalette(nextFrom(paletteRng))
      : getFidenzaPalette(params.appearance.paletteKey);

  const bgHsl = palette.pickBackground(params.shape.scalePreset ?? 'medium', nextFrom(backgroundRng));
  const background = hslToCss(bgHsl);

  const noiseSeed = shapeRoot.seedFor(FIDENZA_RANDOM_STREAMS.fieldNoise);

  onProgress?.('Building flow field');
  const field = buildFlowField(params, noiseSeed);

  onProgress?.('Generating curves');
  const growingCurves = generateCurves(params, shapeWidthRng, shapeSpawnRng, field);

  const unsortedCurves: FidenzaCurve[] = growingCurves.map((c) => ({
    id: c.id,
    points: c.points,
    width: c.width,
    segmentRanges: [],
    segmentColors: [],
  }));

  // Sort before segmentation so the RNG sequence matches the sorted curve order.
  const orderedCurves = params.segmentation.sortByWidth
    ? [...unsortedCurves].sort((a, b) => b.width - a.width)
    : unsortedCurves;

  onProgress?.('Segmenting');
  const segmentations = buildSegmentation(orderedCurves, params, palette, bgHsl, segmentationRng, renderSamplesRng);

  const curves: FidenzaCurve[] = orderedCurves.map((c, i) => ({
    ...c,
    segmentRanges: segmentations[i]?.segmentRanges ?? [],
    segmentColors: segmentations[i]?.segmentColors ?? [],
    arcLengthBoundaries: segmentations[i]?.arcLengthBoundaries,
    arcLengthBaseColor: segmentations[i]?.arcLengthBaseColor,
  }));

  const renderConfig: FidenzaRenderConfig = {
    renderMode: params.rendering.renderMode,
    background,
    canvasWidth: params.shape.canvasWidth,
    stepLength: params.shape.stepLength,
    borderWidth: params.shape.borderWidth,
    edgeStrokeWeight: params.rendering.edgeStrokeWeight,
    edgeStrokeOpacity: params.rendering.edgeStrokeOpacity,
    boilAmount: params.rendering.boilAmount,
    texture: params.appearance.texture,
    brushDensity: params.rendering.brushDensity,
    brushNoise: params.rendering.brushNoise,
    brushOpacity: params.rendering.brushOpacity,
    brushSpanJitter: params.rendering.brushSpanJitter,
    brushBoil: params.rendering.brushBoil,
    angleDivisor: params.rendering.angleDivisor,
  };

  return {
    canvasWidth: params.shape.canvasWidth,
    canvasHeight: params.shape.canvasHeight,
    background,
    curves,
    renderConfig,
  };
}

// Re-export for engine.ts rendering use
export { measurePolylineLength as polylineLength };
