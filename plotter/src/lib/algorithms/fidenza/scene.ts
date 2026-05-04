import {
  aabbForSegment,
  distSegmentToSegmentXY,
  segmentsProperlyIntersectXY,
} from '$lib/geometry';
import { createRandomRoot, type RandomStream } from '$lib/random';
import { createSimplexNoise3D, scalarFieldFromSampler } from '$lib/scalarfield';
import { polylineLength as measurePolylineLength } from '$lib/paths';
import {
  ribbonSafeInset,
  ribbonSafeBounds,
  createSegmentRanges,
  type SegmentRange,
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

export interface FidenzaCurve {
  id: number;
  points: Point[];
  width: number;
  segmentRanges: SegmentRange[];
  /** Pre-resolved CSS color strings, one per segment range. */
  segmentColors: string[];
}

export interface FidenzaRenderConfig {
  renderMode: FidenzaRenderMode;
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
  const lineSpacing = Math.max(0.5, canvasWidth * 0.0004);
  const count = Math.max(12, Math.floor((halfWidth / lineSpacing) * Math.max(0.1, density)));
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
    let diff = Math.abs(s - center);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (diff > Math.PI / 2) return false;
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
          let diff = Math.abs(newSeg.growDir - other.growDir) % (Math.PI * 2);
          if (diff > Math.PI) diff = Math.PI * 2 - diff;
          if (diff < Math.PI / 2) continue;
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
    let diff = Math.abs(travelAngle - fieldAtNew);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (diff > Math.PI / 2) { curve.alive = false; return false; }
  }

  if (curve.points.length >= 2) {
    const prev = curve.points[curve.points.length - 2];
    if (!prev) return false;
    const prevAngle = Math.atan2(last.y - prev.y, last.x - prev.x);
    const newAngle = Math.atan2(ny - last.y, nx - last.x);
    let diff = Math.abs(newAngle - prevAngle);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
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
    let diff = Math.abs(fieldAtNew - forwardAngle);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (diff > Math.PI / 2) { curve.alive = false; return false; }
  }

  if (curve.points.length >= 2) {
    const second = curve.points[1];
    if (!second) return false;
    const prevAngle = Math.atan2(second.y - first.y, second.x - first.x);
    const newAngle = Math.atan2(first.y - ny, first.x - nx);
    let diff = Math.abs(newAngle - prevAngle);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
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
      let diff = Math.abs(newAngle - prevAngle);
      if (diff > Math.PI) diff = Math.PI * 2 - diff;
      if (diff > Math.PI * 0.7) return false;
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

  let curveId = 0;
  let consecutiveFailures = 0;
  let totalAttempts = 0;
  const startTime = Date.now();

  while (consecutiveFailures < params.shape.maxSpawnAttempts) {
    if (Date.now() - startTime > params.shape.maxGenerationTime) break;
    if (++totalAttempts > params.shape.maxSpawnAttempts) break;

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

    const x = shapeSpawnRng.float(bounds.minX, bounds.maxX);
    const y = shapeSpawnRng.float(bounds.minY, bounds.maxY);

    if (!testGrow(x, y, w, curveId, field, hash, params)) {
      consecutiveFailures++;
      continue;
    }

    const curve: GrowingCurve = { id: curveId, points: [{ x, y }], width: w, segCounter: 0, alive: true };

    for (let step = 0; step < params.shape.maxSteps; step++) {
      if (!growForward(curve, field, hash, params)) break;
    }

    curve.alive = true;
    for (let step = 0; step < params.shape.maxSteps; step++) {
      if (!growBackward(curve, field, hash, params)) break;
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

function buildSegmentation(
  curves: FidenzaCurve[],
  params: Readonly<FidenzaParams>,
  palette: FidenzaPalette,
  bgHsl: FidenzaHslColor,
  segmentationRng: RandomStream,
  renderSamplesRng: RandomStream,
): void {
  const nextFrom = (rng: RandomStream) => () => rng.next();
  const outlined = params.rendering.renderMode === 'outline';

  if (params.segmentation.sortByWidth) {
    curves.sort((a, b) => b.width - a.width);
  }

  for (const curve of curves) {
    curve.segmentRanges = createSegmentRanges({
      points: curve.points,
      pointCount: curve.points.length,
      width: curve.width,
      stepLength: params.shape.stepLength,
      segmentMode: params.segmentation.segmentMode,
      segmentCountPerSide: params.segmentation.segmentCountPerSide,
      segmentSpan: params.segmentation.segmentSpan,
      segmentSpanVariance: params.segmentation.segmentSpanVariance,
      centerBodyBias: params.segmentation.centerBodyBias,
      segmentSymmetry: params.segmentation.segmentSymmetry,
      chunkMinScale: params.segmentation.chunkMinScale,
      chunkMaxScale: params.segmentation.chunkMaxScale,
      chunkSkew: params.segmentation.chunkSkew,
      rnd: nextFrom(segmentationRng),
    });

    // Resolve colors eagerly so FidenzaScene is fully JSON-serialisable.
    curve.segmentColors = curve.segmentRanges.map(() => {
      const samples = captureColorSamples(palette, nextFrom(renderSamplesRng));
      return resolveColorFromSamples(palette, samples, bgHsl, curve.width, outlined);
    });
  }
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

  const curves: FidenzaCurve[] = growingCurves.map((c) => ({
    id: c.id,
    points: c.points,
    width: c.width,
    segmentRanges: [],
    segmentColors: [],
  }));

  onProgress?.('Segmenting');
  buildSegmentation(curves, params, palette, bgHsl, segmentationRng, renderSamplesRng);

  const renderConfig: FidenzaRenderConfig = {
    renderMode: params.rendering.renderMode,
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
