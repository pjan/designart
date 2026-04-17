/* eslint-disable @typescript-eslint/no-non-null-assertion --
   Pixel array accesses (p.pixels[i]) and p5 rendering infrastructure are
   guaranteed non-null at runtime — p5 initialises the pixels array to a
   correctly-sized Uint8ClampedArray before any texture function runs.
   Fixing all occurrences with `?? 0` would add noise without safety benefit. */
/* eslint-disable prefer-const -- ported from JS source; some variables are
   declared with let following the original pattern even when not reassigned */
import p5 from 'p5';
import {
  type FidenzaParams,
  type FidenzaRenderMode,
  type FieldType,
  type FieldLayer,
  type TextureType,
} from './params.ts';
import type { SketchInstance } from '$algorithms/types.ts';
import { evalFormula } from '$lib/flowfield/formula.ts';
import { getPalette as coreGetPalette, type Palette } from '$lib/core/palettes.ts';

// ═══════════════════════════════════════════════════════════════════════
// FIDENZA - Flow Field Generative Art (p5.js instance-mode TypeScript port)
// ═══════════════════════════════════════════════════════════════════════

// --- Internal types ---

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

export interface SegmentRange {
  startIdx: number;
  endIdx: number;
  role: 'base' | 'overlay';
  side?: 'left' | 'right';
}

interface RenderChunk extends SegmentRange {
  color: string;
}

export interface SoftShapeLineSpec {
  t: number;
  tStart: number;
  tEnd: number;
}

interface Point {
  x: number;
  y: number;
}

interface FieldParams {
  canvasW: number;
  canvasH: number;
  noiseScale: number;
  angleMultiplier: number;
  angle: number;
  spiralRamp: number;
  frequency: number;
  phaseOffset: number;
  centerX: number;
  centerY: number;
  centerX2: number;
  centerY2: number;
  warpAmount?: number;
  obstacleRadius?: number;
  formula?: string;
}

interface FieldDef {
  name: string;
  usesNoiseScale: boolean;
  usesAngleMultiplier: boolean;
  usesCenter: boolean;
  usesCenter2?: boolean;
  usesWarpAmount?: boolean;
  usesObstacleRadius?: boolean;
  noSingularities?: boolean;
  fn: (x: number, y: number, fp: FieldParams) => number;
}

interface EngineRuntimeParams {
  seed: number;
  canvasWidth: number;
  canvasHeight: number;
  borderWidth: number;
  fieldLayers: FieldLayer[];
  stepLength: number;
  maxSteps: number;
  minCurveLength: number;
  maxSpawnAttempts: number;
  maxGenerationTime: number;
  minWidth: number;
  maxWidth: number;
  widthSkew: number;
  collisionMargin: number;
  collisionMode: FidenzaParams['shape']['collisionMode'];
  edgeStrokeWeight: number;
  edgeStrokeOpacity: number;
  boilAmount: number;
  texture: TextureType;
  paletteKey: string;
  sortByWidth: boolean;
  segmentMode: FidenzaParams['segmentation']['segmentMode'];
  segmentCountPerSide: number;
  segmentSpan: number;
  segmentSpanVariance: number;
  centerBodyBias: number;
  segmentSymmetry: number;
  chunkMinScale: number;
  chunkMaxScale: number;
  chunkSkew: number;
  renderMode: FidenzaRenderMode;
  brushDensity: number;
  brushNoise: number;
  brushOpacity: number;
  brushSpanJitter: number;
  brushBoil: number;
  marginInset: number;
  edgeBleed: number;
  angleDivisor: number;
  uniformWidth: boolean;
  uniformWidthValue: number;
  exploreSeed: number | null;
}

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
  return Math.max(
    0,
    borderWidth + marginInset + Math.max(stepLength, curveWidth / 2) - edgeBleed,
  );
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
  const inset = curveSafeInset(
    params.borderWidth,
    params.marginInset,
    params.edgeBleed,
    params.stepLength,
    params.curveWidth,
  );

  return {
    minX: inset,
    maxX: params.canvasWidth - inset,
    minY: inset,
    maxY: params.canvasHeight - inset,
  };
}

export function createSegmentRanges(params: {
  points: Point[];
  pointCount: number;
  width: number;
  stepLength: number;
  segmentMode: 'standard' | 'superBlocks' | 'chunkedBlocks' | 'square' | 'singleBody';
  segmentCountPerSide: number;
  segmentSpan: number;
  segmentSpanVariance: number;
  centerBodyBias: number;
  segmentSymmetry: number;
  chunkMinScale: number;
  chunkMaxScale: number;
  chunkSkew: number;
  rnd: () => number;
}): SegmentRange[] {
  const {
    points,
    pointCount,
    width,
    stepLength,
    segmentMode,
    segmentCountPerSide,
    segmentSpan,
    segmentSpanVariance,
    centerBodyBias,
    segmentSymmetry,
    chunkMinScale,
    chunkMaxScale,
    chunkSkew,
    rnd,
  } = params;
  if (segmentMode === 'singleBody') {
    return createSingleBodySegmentRanges(pointCount);
  }
  if (segmentMode === 'chunkedBlocks') {
    return createChunkedBlockRanges({
      pointCount,
      width,
      stepLength,
      chunkMinScale,
      chunkMaxScale,
      chunkSkew,
      rnd,
    });
  }
  if (segmentMode === 'square') {
    return createSquareSegmentRanges({ points, width });
  }

  return createOverlaySegmentRanges({
    pointCount,
    width,
    stepLength,
    segmentMode,
    segmentCountPerSide,
    segmentSpan,
    segmentSpanVariance,
    centerBodyBias,
    segmentSymmetry,
    rnd,
  });
}

export function createChunkedBlockRanges(params: {
  pointCount: number;
  width: number;
  stepLength: number;
  chunkMinScale: number;
  chunkMaxScale: number;
  chunkSkew: number;
  rnd: () => number;
}): SegmentRange[] {
  const { pointCount, width, stepLength, chunkMinScale, chunkMaxScale, chunkSkew, rnd } = params;
  const lastIdx = pointCount - 1;

  if (lastIdx <= 0) {
    return [{ startIdx: 0, endIdx: Math.max(0, lastIdx), role: 'overlay' }];
  }

  const widthUnit = Math.max(width / Math.max(stepLength, 1), 1);
  const minScale = Math.max(0.1, Math.min(chunkMinScale, chunkMaxScale));
  const maxScale = Math.max(minScale, chunkMaxScale);
  const minChunkPoints = Math.max(1, Math.round(minScale * widthUnit));
  const maxChunkPoints = Math.max(minChunkPoints, Math.round(maxScale * widthUnit));

  const segments: SegmentRange[] = [];
  let startIdx = 0;

  while (startIdx < lastIdx) {
    const t = skewedRandomWith(rnd, chunkSkew);
    const chunkLen = Math.max(
      1,
      Math.floor(minChunkPoints + t * (maxChunkPoints - minChunkPoints)),
    );
    const endIdx = Math.min(startIdx + chunkLen, lastIdx);
    segments.push({ startIdx, endIdx, role: 'overlay' });
    startIdx = endIdx;
  }

  return segments.length > 0
    ? segments
    : [{ startIdx: 0, endIdx: lastIdx, role: 'overlay' }];
}

export function createSingleBodySegmentRanges(pointCount: number): SegmentRange[] {
  const lastIdx = pointCount - 1;
  return [{ startIdx: 0, endIdx: Math.max(0, lastIdx), role: 'base' }];
}

function createOverlaySegmentRanges(params: {
  pointCount: number;
  width: number;
  stepLength: number;
  segmentMode: 'standard' | 'superBlocks';
  segmentCountPerSide: number;
  segmentSpan: number;
  segmentSpanVariance: number;
  centerBodyBias: number;
  segmentSymmetry: number;
  rnd: () => number;
}): SegmentRange[] {
  const {
    pointCount,
    width,
    stepLength,
    segmentMode,
    segmentCountPerSide,
    segmentSpan,
    segmentSpanVariance,
    centerBodyBias,
    segmentSymmetry,
    rnd,
  } = params;
  const lastIdx = pointCount - 1;
  if (lastIdx <= 0) {
    return [{ startIdx: 0, endIdx: Math.max(0, lastIdx), role: 'base' }];
  }

  const clamp = (value: number, min: number, max: number): number =>
    Math.max(min, Math.min(max, value));

  const effectiveCount = clamp(
    Math.floor(segmentMode === 'superBlocks' ? Math.min(segmentCountPerSide, 3) : segmentCountPerSide),
    0,
    6,
  );
  const minOverlayPoints = Math.max(3, Math.round((width / Math.max(stepLength, 1)) * 0.6));
  const minSpacing = Math.max(1, Math.round(minOverlayPoints * 0.5));
  const endpointSafety = clamp(Math.round(pointCount * 0.02), 1, 3);
  const protectedCenterFraction = clamp(0.15 + centerBodyBias * 0.5, 0.15, 0.65);
  const protectedCenterPoints = clamp(
    Math.round(pointCount * protectedCenterFraction),
    minOverlayPoints,
    pointCount,
  );
  const centerStart = Math.floor((pointCount - protectedCenterPoints) / 2);
  const centerEnd = centerStart + protectedCenterPoints - 1;
  const centerGap = Math.max(1, Math.round(minOverlayPoints * 0.3));
  const maxDepth = centerStart - centerGap - 1;
  const minDepth = endpointSafety + minOverlayPoints - 1;

  const ranges: SegmentRange[] = [
    { startIdx: 0, endIdx: lastIdx, role: 'base' },
  ];

  if (effectiveCount === 0 || maxDepth < minDepth || centerEnd >= lastIdx) {
    return ranges;
  }

  const spanT = clamp((segmentSpan - 0.03) / (0.45 - 0.03), 0, 1);
  const reachScale = segmentMode === 'superBlocks'
    ? 0.45 + spanT * 0.55
    : 0.25 + spanT * 0.75;
  const varianceScale = (segmentMode === 'superBlocks' ? 0.5 : 1) * segmentSpanVariance;
  const symmetry = segmentMode === 'superBlocks'
    ? Math.max(0.75, segmentSymmetry)
    : segmentSymmetry;
  const quantStep = segmentMode === 'superBlocks'
    ? Math.max(minSpacing, Math.round(width / Math.max(stepLength, 1) * 0.75))
    : 1;
  const maximumReach = clamp(
    Math.round(maxDepth * reachScale),
    minDepth,
    maxDepth,
  );

  function quantizeDepth(depth: number): number {
    if (quantStep <= 1) return depth;
    return Math.round(depth / quantStep) * quantStep;
  }

  function independentDepth(index: number): number {
    const t = effectiveCount === 1 ? 1 : (index + 1) / effectiveCount;
    const baseDepth = minDepth + (maximumReach - minDepth) * t;
    const jitter = (rnd() * 2 - 1) * varianceScale * maximumReach * 0.5;
    return quantizeDepth(Math.round(baseDepth + jitter));
  }

  function buildSideDepths(mirrorFrom?: number[]): number[] {
    const depths: number[] = [];
    let previous = minDepth - minSpacing;

    for (let index = 0; index < effectiveCount; index++) {
      const rawIndependent = independentDepth(index);
      const rawMirrored = mirrorFrom?.[index] ?? rawIndependent;
      const blended = Math.round(rawMirrored * symmetry + rawIndependent * (1 - symmetry));
      const clamped = clamp(
        quantizeDepth(blended),
        Math.max(minDepth, previous + minSpacing),
        maximumReach,
      );

      if (clamped < minDepth || clamped > maximumReach) continue;
      if (clamped - previous < minSpacing) continue;

      depths.push(clamped);
      previous = clamped;
    }

    return depths;
  }

  const leftDepths = buildSideDepths();
  const rightDepths = buildSideDepths(leftDepths);

  const leftRanges = leftDepths
    .map<SegmentRange>((depth) => ({
      startIdx: 0,
      endIdx: depth,
      role: 'overlay',
      side: 'left',
    }))
    .reverse();

  const rightRanges = rightDepths
    .map<SegmentRange>((depth) => ({
      startIdx: lastIdx - depth,
      endIdx: lastIdx,
      role: 'overlay',
      side: 'right',
    }))
    .reverse();

  return [...ranges, ...leftRanges, ...rightRanges];
}

export function createSquareSegmentRanges(params: {
  points: Point[];
  width: number;
}): SegmentRange[] {
  const { points, width } = params;
  const pointCount = points.length;
  const lastIdx = pointCount - 1;

  if (lastIdx <= 0) {
    return [{ startIdx: 0, endIdx: Math.max(0, lastIdx), role: 'overlay' }];
  }

  const targetLength = Math.max(width, 1);
  const minTailLength = targetLength * 0.5;
  const segments: SegmentRange[] = [];
  let startIdx = 0;
  let accumulated = 0;

  for (let i = 1; i < pointCount; i++) {
    const prev = points[i - 1]!;
    const cur = points[i]!;
    const dx = cur.x - prev.x;
    const dy = cur.y - prev.y;
    accumulated += Math.sqrt(dx * dx + dy * dy);

    if (accumulated >= targetLength) {
      segments.push({ startIdx, endIdx: i, role: 'overlay' });
      startIdx = i;
      accumulated = 0;
    }
  }

  if (segments.length === 0) {
    return [{ startIdx: 0, endIdx: lastIdx, role: 'overlay' }];
  }

  if (startIdx < lastIdx) {
    let tailLength = 0;
    for (let i = startIdx + 1; i < pointCount; i++) {
      const prev = points[i - 1]!;
      const cur = points[i]!;
      const dx = cur.x - prev.x;
      const dy = cur.y - prev.y;
      tailLength += Math.sqrt(dx * dx + dy * dy);
    }

    if (tailLength < minTailLength) {
      segments[segments.length - 1]!.endIdx = lastIdx;
    } else {
      segments.push({ startIdx, endIdx: lastIdx, role: 'overlay' });
    }
  }

  return segments;
}

export function captureColorSamples(palette: Palette, rnd: () => number): number[] {
  if (!palette.pickColorFn) return [rnd()];

  const samples: number[] = [];
  palette.pickColorFn(() => {
    const value = rnd();
    samples.push(value);
    return value;
  });
  return samples;
}

export function resolveColorFromSamples(palette: Palette, samples: readonly number[]): string {
  if (palette.pickColorFn) {
    let index = 0;
    return palette.pickColorFn(() => samples[index++] ?? 0);
  }

  let totalWeight = 0;
  for (const c of palette.colors) totalWeight += c.weight;
  let pick = (samples[0] ?? 0) * totalWeight;
  for (const c of palette.colors) {
    pick -= c.weight;
    if (pick < 0) return c.hex;
  }
  return palette.colors[0]?.hex ?? '#000000';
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

function polylineLength(points: Point[]): number {
  if (points.length < 2) return 0;
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1]!;
    const cur = points[i]!;
    const dx = cur.x - prev.x;
    const dy = cur.y - prev.y;
    total += Math.sqrt(dx * dx + dy * dy);
  }
  return total;
}

function lerpPolyline(points: Point[], t: number, totalLength: number): Point {
  if (points.length === 0) return { x: 0, y: 0 };
  if (points.length === 1 || totalLength <= 0) return points[0]!;

  const target = Math.max(0, Math.min(1, t)) * totalLength;
  let walked = 0;
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1]!;
    const cur = points[i]!;
    const dx = cur.x - prev.x;
    const dy = cur.y - prev.y;
    const segLen = Math.sqrt(dx * dx + dy * dy);
    if (walked + segLen >= target) {
      const localT = segLen === 0 ? 0 : (target - walked) / segLen;
      return {
        x: prev.x + (cur.x - prev.x) * localT,
        y: prev.y + (cur.y - prev.y) * localT,
      };
    }
    walked += segLen;
  }

  return points[points.length - 1]!;
}

export function createSoftShapeLineSpecs(params: {
  halfWidth: number;
  curveLength: number;
  canvasWidth: number;
  density: number;
  spanJitter: number;
  seed: number;
}): SoftShapeLineSpec[] {
  // Source-style Soft Shapes: dense parallel lines with Gaussian cutoffs.
  const {
    halfWidth,
    curveLength,
    canvasWidth,
    density,
    spanJitter,
    seed,
  } = params;
  const lineSpacing = Math.max(0.5, canvasWidth * 0.0004);
  const count = Math.max(12, Math.floor((halfWidth / lineSpacing) * Math.max(0.1, density)));
  const spreadBase = Math.max(0.002, 0.013 * (1 - curveLength / Math.max(1, canvasWidth)));
  const spread = spreadBase * Math.max(0.1, spanJitter * 12);
  const specs: SoftShapeLineSpec[] = [];

  for (let i = 0; i < count; i++) {
    const t = count === 0 ? 0.5 : i / count;
    const tStart = deterministicGaussian(seed + i * 17, 2 * spread, spread);
    const tEnd = deterministicGaussian(seed + i * 17 + 1, 1 - 2 * spread, spread);
    specs.push({ t, tStart, tEnd });
  }

  return specs;
}

function normalizeEngineParams(params: Readonly<FidenzaParams>): EngineRuntimeParams {
  return {
    seed: params.shape.seed,
    canvasWidth: params.shape.canvasWidth,
    canvasHeight: params.shape.canvasHeight,
    borderWidth: params.shape.borderWidth,
    fieldLayers: params.shape.fieldLayers,
    stepLength: params.shape.stepLength,
    maxSteps: params.shape.maxSteps,
    minCurveLength: params.shape.minCurveLength,
    maxSpawnAttempts: params.shape.maxSpawnAttempts,
    maxGenerationTime: params.shape.maxGenerationTime,
    minWidth: params.shape.minWidth,
    maxWidth: params.shape.maxWidth,
    widthSkew: params.shape.widthSkew,
    collisionMargin: params.shape.collisionMargin,
    collisionMode: params.shape.collisionMode,
    edgeStrokeWeight: params.rendering.edgeStrokeWeight,
    edgeStrokeOpacity: params.rendering.edgeStrokeOpacity,
    boilAmount: params.rendering.boilAmount,
    texture: params.appearance.texture,
    paletteKey: params.appearance.paletteKey,
    sortByWidth: params.segmentation.sortByWidth,
    segmentMode: params.segmentation.segmentMode,
    segmentCountPerSide: params.segmentation.segmentCountPerSide,
    segmentSpan: params.segmentation.segmentSpan,
    segmentSpanVariance: params.segmentation.segmentSpanVariance,
    centerBodyBias: params.segmentation.centerBodyBias,
    segmentSymmetry: params.segmentation.segmentSymmetry,
    chunkMinScale: params.segmentation.chunkMinScale,
    chunkMaxScale: params.segmentation.chunkMaxScale,
    chunkSkew: params.segmentation.chunkSkew,
    renderMode: params.rendering.renderMode,
    brushDensity: params.rendering.brushDensity,
    brushNoise: params.rendering.brushNoise,
    brushOpacity: params.rendering.brushOpacity,
    brushSpanJitter: params.rendering.brushSpanJitter,
    brushBoil: params.rendering.brushBoil,
    marginInset: params.shape.marginInset,
    edgeBleed: params.shape.edgeBleed,
    angleDivisor: params.rendering.angleDivisor,
    uniformWidth: params.shape.uniformWidth,
    uniformWidthValue: params.shape.uniformWidthValue,
    exploreSeed: params.exploreSeed,
  };
}

export function createSketch(
  container: HTMLElement,
  params: Readonly<FidenzaParams>,
): SketchInstance {
  const ps: Readonly<EngineRuntimeParams> = normalizeEngineParams(params);
  const activeRenderMode: FidenzaRenderMode = ps.renderMode;

  let p5Instance: p5 | null = null;
  let exportSVGRef: (() => void) | null = null;

  const sketch = (p: p5): void => {
    // --- Module-level state (closured) ---
    let currentPalette: Palette | null = null;
    let flowField: number[] = [];
    let flowCols = 0;
    let flowRows = 0;
    const flowCellSize = 5;
    let curves: Curve[] = [];
    let spatialHash: SpatialHash | null = null;

    // lerpAngle implemented locally — p5 doesn't expose this as an instance method
    const lerpAngle = (a: number, b: number, t: number): number => {
      let diff = b - a;
      while (diff > p.PI) diff -= p.TWO_PI;
      while (diff < -p.PI) diff += p.TWO_PI;
      return a + diff * t;
    };

    // --- FIELD_DEFS must be defined inside the sketch closure to access `p` ---
    const FIELD_DEFS: Record<FieldType, FieldDef> = {
      perlin: {
        name: 'Perlin Noise',
        usesNoiseScale: true,
        usesAngleMultiplier: true,
        usesCenter: false,
        fn: (x, y, fp) =>
          p.noise(x * fp.noiseScale, y * fp.noiseScale) * p.PI * fp.angleMultiplier,
      },
      curl: {
        name: 'Curl Noise',
        usesNoiseScale: true,
        usesAngleMultiplier: false,
        usesCenter: false,
        fn: (x, y, fp) => {
          const s = fp.noiseScale;
          const e = Math.max(5, Math.min(100, 0.05 / s));
          const dPdy =
            (p.noise(x * s, (y + e) * s) - p.noise(x * s, (y - e) * s)) /
            (2 * e * s);
          const dPdx =
            (p.noise((x + e) * s, y * s) - p.noise((x - e) * s, y * s)) /
            (2 * e * s);
          const mag = Math.sqrt(dPdx * dPdx + dPdy * dPdy);
          if (mag < 0.0005) return 0;
          return p.atan2(-dPdx, dPdy);
        },
      },
      vortex: {
        name: 'Vortex',
        usesNoiseScale: false,
        usesAngleMultiplier: false,
        usesCenter: true,
        fn: (x, y, fp) => {
          const cx = (fp.centerX ?? 0.5) * fp.canvasW;
          const cy = (fp.centerY ?? 0.5) * fp.canvasH;
          return p.atan2(y - cy, x - cx) + p.HALF_PI;
        },
      },
      spiral: {
        name: 'Spiral',
        usesNoiseScale: false,
        usesAngleMultiplier: false,
        usesCenter: true,
        noSingularities: true,
        fn: (x, y, fp) => {
          const cx = (fp.centerX ?? 0.5) * fp.canvasW;
          const cy = (fp.centerY ?? 0.5) * fp.canvasH;
          const ramp = fp.spiralRamp ?? fp.noiseScale ?? 0.001;
          return p.atan2(y - cy, x - cx) + p.HALF_PI + p.dist(x, y, cx, cy) * ramp;
        },
      },
      sinusoidal: {
        name: 'Sinusoidal',
        usesNoiseScale: false,
        usesAngleMultiplier: false,
        usesCenter: false,
        fn: (x, y, fp) => {
          const freq = (fp.frequency ?? fp.noiseScale ?? 0.001) * 10;
          const phase = fp.phaseOffset ?? (fp.angleMultiplier ?? 0) * p.HALF_PI;
          return p.atan2(
            p.sin(x * freq + phase),
            p.cos(y * freq * 0.8),
          );
        },
      },
      dipole: {
        name: 'Dipole',
        usesNoiseScale: false,
        usesAngleMultiplier: false,
        usesCenter: true,
        usesCenter2: true,
        fn: (x, y, fp) => {
          const p1x = (fp.centerX ?? 0.33) * fp.canvasW;
          const p1y = (fp.centerY ?? 0.5) * fp.canvasH;
          const p2x = (fp.centerX2 ?? 0.67) * fp.canvasW;
          const p2y = (fp.centerY2 ?? 0.5) * fp.canvasH;
          const a1 = p.atan2(y - p1y, x - p1x);
          const r1 = p.dist(x, y, p1x, p1y);
          const a2 = p.atan2(y - p2y, x - p2x);
          const r2 = p.dist(x, y, p2x, p2y);
          const vx = p.cos(a1) / (r1 + 1) - p.cos(a2) / (r2 + 1);
          const vy = p.sin(a1) / (r1 + 1) - p.sin(a2) / (r2 + 1);
          return p.atan2(vy, vx);
        },
      },
      perlinVortex: {
        name: 'Perlin + Vortex',
        usesNoiseScale: true,
        usesAngleMultiplier: true,
        usesCenter: true,
        fn: (x, y, fp) => {
          const cx = (fp.centerX ?? 0.5) * fp.canvasW;
          const cy = (fp.centerY ?? 0.5) * fp.canvasH;
          const noiseAngle =
            p.noise(x * fp.noiseScale, y * fp.noiseScale) * p.PI * fp.angleMultiplier;
          const vortexAngle = p.atan2(y - cy, x - cx) + p.HALF_PI;
          const d =
            p.dist(x, y, cx, cy) / (Math.min(fp.canvasW, fp.canvasH) * 0.5);
          const blend = p.constrain(d, 0, 1);
          const vx =
            p.cos(vortexAngle) * (1 - blend) + p.cos(noiseAngle) * blend;
          const vy =
            p.sin(vortexAngle) * (1 - blend) + p.sin(noiseAngle) * blend;
          return p.atan2(vy, vx);
        },
      },
      domainWarp: {
        name: 'Domain Warp',
        usesNoiseScale: true,
        usesAngleMultiplier: true,
        usesCenter: false,
        usesWarpAmount: true,
        fn: (x, y, fp) => {
          const s = fp.noiseScale;
          const w = fp.warpAmount ?? 200;
          const wx = p.noise(x * s + 1000, y * s) * w;
          const wy = p.noise(x * s, y * s + 1000) * w;
          return p.noise((x + wx) * s, (y + wy) * s) * p.PI * fp.angleMultiplier;
        },
      },
      streamFunction: {
        name: 'Stream Function',
        usesNoiseScale: true,
        usesAngleMultiplier: false,
        usesCenter: false,
        fn: (x, y, fp) => {
          const s = fp.noiseScale;
          const vx = -p.sin(x * s) * p.sin(y * s);
          const vy = -p.cos(x * s) * p.cos(y * s);
          if (Math.abs(vx) < 0.001 && Math.abs(vy) < 0.001) return 0;
          return p.atan2(vy, vx);
        },
      },
      ridged: {
        name: 'Ridged Noise',
        usesNoiseScale: true,
        usesAngleMultiplier: true,
        usesCenter: false,
        fn: (x, y, fp) => {
          const ridge =
            1 -
            Math.abs(
              p.noise(x * fp.noiseScale, y * fp.noiseScale) * 2 - 1,
            );
          return ridge * p.PI * fp.angleMultiplier;
        },
      },
      cylinder: {
        name: 'Cylinder Flow',
        usesNoiseScale: false,
        usesAngleMultiplier: false,
        usesCenter: true,
        usesObstacleRadius: true,
        fn: (x, y, fp) => {
          const cx = (fp.centerX ?? 0.5) * fp.canvasW;
          const cy = (fp.centerY ?? 0.5) * fp.canvasH;
          const R = (fp.obstacleRadius ?? 0.15) * Math.min(fp.canvasW, fp.canvasH);
          const dx = x - cx;
          const dy = y - cy;
          const r2 = dx * dx + dy * dy;
          const R2 = R * R;
          if (r2 < R2 * 1.02) return p.atan2(dy, dx) + p.HALF_PI;
          const r4 = r2 * r2;
          const factor = R2 / r4;
          const vx = 1 - factor * (dx * dx - dy * dy);
          const vy = factor * 2 * dx * dy;
          return p.atan2(vy, vx);
        },
      },
      beltrami: {
        name: 'Beltrami',
        usesNoiseScale: true,
        usesAngleMultiplier: true,
        usesCenter: false,
        fn: (x, y, fp) => {
          const s = fp.noiseScale;
          const B = fp.angleMultiplier;
          const vx = p.cos(x * s) + B * p.sin(y * s);
          const vy = B * p.sin(x * s) + B * p.cos(y * s);
          if (Math.abs(vx) < 0.001 && Math.abs(vy) < 0.001) return 0;
          return p.atan2(vy, vx);
        },
      },
      custom: {
        name: 'Custom Formula',
        usesNoiseScale: false,
        usesAngleMultiplier: false,
        usesCenter: false,
        fn: (x, y, fp) => {
          if (!fp.formula) return 0;
          return evalFormula(
            fp.formula,
            x, y,
            (nx, ny, nz) => p.noise(nx, ny ?? 0, nz ?? 0),
            (x1, y1, x2, y2) => p.dist(x1, y1, x2, y2),
          );
        },
      },
      constant: {
        name: 'Constant Angle',
        usesNoiseScale: false,
        usesAngleMultiplier: false,
        usesCenter: false,
        noSingularities: true,
        fn: (_x, _y, fp) => fp.angle ?? 0,
      },
    };

    // --- Color helpers ---

    function getPalette(key: string): Palette {
      return coreGetPalette(key);
    }

    function resolveBackground(palette: Palette): string {
      return palette.pickBackgroundFn
        ? palette.pickBackgroundFn(ps.seed)
        : palette.background;
    }

    function assignSegmentRanges(curve: Curve): void {
      curve.segmentRanges = createSegmentRanges({
        points: curve.points,
        pointCount: curve.points.length,
        width: curve.width,
        stepLength: ps.stepLength,
        segmentMode: ps.segmentMode,
        segmentCountPerSide: ps.segmentCountPerSide,
        segmentSpan: ps.segmentSpan,
        segmentSpanVariance: ps.segmentSpanVariance,
        centerBodyBias: ps.centerBodyBias,
        segmentSymmetry: ps.segmentSymmetry,
        chunkMinScale: ps.chunkMinScale,
        chunkMaxScale: ps.chunkMaxScale,
        chunkSkew: ps.chunkSkew,
        rnd: () => p.random(),
      });
    }

    function captureRenderSamples(curve: Curve): void {
      curve.segmentColorSamples = curve.segmentRanges.map(() =>
        captureColorSamples(currentPalette!, () => p.random()),
      );
    }

    function buildRenderChunks(curve: Curve): RenderChunk[] {
      return curve.segmentRanges.map((range, index) => ({
        ...range,
        color: resolveColorFromSamples(
          currentPalette!,
          curve.segmentColorSamples[index] ?? [],
        ),
      }));
    }

    // --- Flow Field ---

    function buildLayeredFunction(): (x: number, y: number) => number {
      const layers = ps.fieldLayers;
      if (!layers || layers.length === 0) {
        return (_x, _y) => 0;
      }
      return (x: number, y: number) => {
        let vx = 0;
        let vy = 0;
        for (const layer of layers) {
          const fieldDef = FIELD_DEFS[layer.type as FieldType];
          if (!fieldDef) continue;
          const fp: FieldParams = {
            canvasW: ps.canvasWidth,
            canvasH: ps.canvasHeight,
            noiseScale: layer.noiseScale || 0.001,
            angleMultiplier: layer.angleMultiplier || 2,
            angle: layer.angle ?? 0,
            spiralRamp: layer.spiralRamp ?? 0.001,
            frequency: layer.frequency ?? 0.001,
            phaseOffset: layer.phaseOffset ?? 0,
            centerX: layer.centerX ?? 0.5,
            centerY: layer.centerY ?? 0.5,
            centerX2: layer.centerX2 ?? 0.67,
            centerY2: layer.centerY2 ?? 0.5,
            warpAmount: layer.warpAmount,
            obstacleRadius: layer.obstacleRadius,
            formula: layer.formula,
          };
          const angle = fieldDef.fn(x, y, fp);
          vx += p.cos(angle) * layer.weight;
          vy += p.sin(angle) * layer.weight;
        }
        return p.atan2(vy, vx);
      };
    }

    function computeFlowField(): void {
      flowCols = Math.ceil(ps.canvasWidth / flowCellSize) + 1;
      flowRows = Math.ceil(ps.canvasHeight / flowCellSize) + 1;
      flowField = new Array(flowCols * flowRows) as number[];

      const fieldFn = buildLayeredFunction();

      for (let row = 0; row < flowRows; row++) {
        for (let col = 0; col < flowCols; col++) {
          const x = col * flowCellSize;
          const y = row * flowCellSize;
          let angle = fieldFn(x, y);
          if (!isFinite(angle)) angle = 0;
          flowField[col + row * flowCols] = angle;
        }
      }
    }

    function getFlowAngle(x: number, y: number): number {
      const gx = x / flowCellSize;
      const gy = y / flowCellSize;

      let col0 = p.floor(gx);
      let row0 = p.floor(gy);
      let col1 = col0 + 1;
      let row1 = row0 + 1;

      col0 = Math.max(0, Math.min(col0, flowCols - 1));
      col1 = Math.max(0, Math.min(col1, flowCols - 1));
      row0 = Math.max(0, Math.min(row0, flowRows - 1));
      row1 = Math.max(0, Math.min(row1, flowRows - 1));

      const fx = gx - Math.floor(gx);
      const fy = gy - Math.floor(gy);

      const a00 = flowField[col0 + row0 * flowCols] ?? 0;
      const a10 = flowField[col1 + row0 * flowCols] ?? 0;
      const a01 = flowField[col0 + row1 * flowCols] ?? 0;
      const a11 = flowField[col1 + row1 * flowCols] ?? 0;

      const top = lerpAngle(a00, a10, fx);
      const bottom = lerpAngle(a01, a11, fx);
      let angle = lerpAngle(top, bottom, fy);

      if (ps.angleDivisor > 0) {
        const quantum = p.PI / ps.angleDivisor;
        angle = Math.round(angle / quantum) * quantum;
      }

      return angle;
    }

    // --- Debug Visualization ---

    function drawFlowFieldDebug(): void {
      const spacing = 30;
      const arrowLen = 12;

      p.stroke(0, 0, 0, 60);
      p.strokeWeight(1);

      for (let y = spacing; y < ps.canvasHeight; y += spacing) {
        for (let x = spacing; x < ps.canvasWidth; x += spacing) {
          const angle = getFlowAngle(x, y);
          const dx = p.cos(angle) * arrowLen;
          const dy = p.sin(angle) * arrowLen;

          p.line(x, y, x + dx, y + dy);

          const headLen = 3;
          const headAngle = p.PI * 0.8;
          p.line(
            x + dx,
            y + dy,
            x + dx + p.cos(angle + headAngle) * headLen,
            y + dy + p.sin(angle + headAngle) * headLen,
          );
          p.line(
            x + dx,
            y + dy,
            x + dx + p.cos(angle - headAngle) * headLen,
            y + dy + p.sin(angle - headAngle) * headLen,
          );
        }
      }
    }

    // --- Texture System ---

    function applyTexture(): void {
      const fn = TEXTURES[ps.texture as TextureType];
      if (fn) fn();
    }

    const TEXTURES: Partial<Record<TextureType, () => void>> = {
      paper() {
        p.loadPixels();
        const d = p.pixelDensity();
        const total = 4 * (p.width * d) * (p.height * d);
        for (let i = 0; i < total; i += 4) {
          const grain = (Math.random() - 0.5) * 12;
          p.pixels[i] = (p.pixels[i] ?? 0) + grain;
          p.pixels[i + 1] = (p.pixels[i + 1] ?? 0) + grain;
          p.pixels[i + 2] = (p.pixels[i + 2] ?? 0) + grain;
        }
        p.updatePixels();
      },

      canvas() {
        p.loadPixels();
        const d = p.pixelDensity();
        const w = p.width * d;
        const h = p.height * d;
        const spacing = 3;
        const strength = 18;
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const i = 4 * (y * w + x);
            const hThread = y % spacing === 0 ? strength : 0;
            const vThread = x % spacing === 0 ? strength : 0;
            const dark =
              Math.max(hThread, vThread) * (0.6 + Math.random() * 0.4);
            p.pixels[i] = (p.pixels[i] ?? 0) - dark;
            p.pixels[i + 1] = (p.pixels[i + 1] ?? 0) - dark;
            p.pixels[i + 2] = (p.pixels[i + 2] ?? 0) - dark;
          }
        }
        p.updatePixels();
      },

      filmGrain() {
        p.loadPixels();
        const d = p.pixelDensity();
        const w = p.width * d;
        const h = p.height * d;
        const blockSize = 2;
        const intensity = 25;
        for (let by = 0; by < h; by += blockSize) {
          for (let bx = 0; bx < w; bx += blockSize) {
            const clusterGrain = (Math.random() - 0.5) * intensity;
            for (let dy = 0; dy < blockSize && by + dy < h; dy++) {
              for (let dx = 0; dx < blockSize && bx + dx < w; dx++) {
                const i = 4 * ((by + dy) * w + (bx + dx));
                const pixelGrain =
                  clusterGrain + (Math.random() - 0.5) * (intensity * 0.4);
                const lum =
                  ((p.pixels[i] ?? 0) +
                    (p.pixels[i + 1] ?? 0) +
                    (p.pixels[i + 2] ?? 0)) /
                  3;
                const midFactor =
                  0.4 + (1.0 - Math.abs(lum - 128) / 128) * 0.6;
                const g = pixelGrain * midFactor;
                p.pixels[i] = (p.pixels[i] ?? 0) + g;
                p.pixels[i + 1] = (p.pixels[i + 1] ?? 0) + g;
                p.pixels[i + 2] = (p.pixels[i + 2] ?? 0) + g;
              }
            }
          }
        }
        p.updatePixels();
      },

      halftone() {
        p.loadPixels();
        const d = p.pixelDensity();
        const w = p.width * d;
        const h = p.height * d;
        const cellSize = 4;
        const blend = 0.35;
        const src = new Uint8ClampedArray(p.pixels);
        for (let cy = 0; cy < h; cy += cellSize) {
          for (let cx = 0; cx < w; cx += cellSize) {
            let totalLum = 0;
            let count = 0;
            for (let dy = 0; dy < cellSize && cy + dy < h; dy++) {
              for (let dx = 0; dx < cellSize && cx + dx < w; dx++) {
                const si = 4 * ((cy + dy) * w + (cx + dx));
                totalLum +=
                  ((src[si] ?? 0) + (src[si + 1] ?? 0) + (src[si + 2] ?? 0)) /
                  3;
                count++;
              }
            }
            const dotR =
              cellSize * 0.5 * (1.0 - totalLum / count / 255);
            const centerX = cx + cellSize * 0.5;
            const centerY = cy + cellSize * 0.5;
            for (let dy = 0; dy < cellSize && cy + dy < h; dy++) {
              for (let dx = 0; dx < cellSize && cx + dx < w; dx++) {
                const i = 4 * ((cy + dy) * w + (cx + dx));
                const dist = Math.sqrt(
                  (cx + dx - centerX) ** 2 + (cy + dy - centerY) ** 2,
                );
                if (dist < dotR) {
                  p.pixels[i] = (p.pixels[i] ?? 0) * 1 - blend;
                  p.pixels[i + 1] = (p.pixels[i + 1] ?? 0) * 1 - blend;
                  p.pixels[i + 2] = (p.pixels[i + 2] ?? 0) * 1 - blend;
                } else {
                  p.pixels[i] =
                    (p.pixels[i] ?? 0) * (1 - blend * 0.5) + 255 * blend * 0.5;
                  p.pixels[i + 1] =
                    (p.pixels[i + 1] ?? 0) * (1 - blend * 0.5) +
                    255 * blend * 0.5;
                  p.pixels[i + 2] =
                    (p.pixels[i + 2] ?? 0) * (1 - blend * 0.5) +
                    255 * blend * 0.5;
                }
              }
            }
          }
        }
        p.updatePixels();
      },

      vignette() {
        p.loadPixels();
        const d = p.pixelDensity();
        const w = p.width * d;
        const h = p.height * d;
        const cx = w * 0.5;
        const cy = h * 0.5;
        const maxDist = Math.sqrt(cx * cx + cy * cy);
        const strength = 0.45;
        const power = 2.2;
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const i = 4 * (y * w + x);
            const dist =
              Math.sqrt((x - cx) ** 2 + (y - cy) ** 2) / maxDist;
            const factor = 1.0 - strength * Math.pow(dist, power);
            p.pixels[i] = (p.pixels[i] ?? 0) * factor;
            p.pixels[i + 1] = (p.pixels[i + 1] ?? 0) * factor;
            p.pixels[i + 2] = (p.pixels[i + 2] ?? 0) * factor;
          }
        }
        p.updatePixels();
      },

      worn() {
        p.loadPixels();
        const d = p.pixelDensity();
        const w = p.width * d;
        const h = p.height * d;
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const i = 4 * (y * w + x);
            if (Math.random() < 0.0008) {
              const bright = 60 + Math.random() * 40;
              p.pixels[i] = Math.min(255, (p.pixels[i] ?? 0) + bright);
              p.pixels[i + 1] = Math.min(
                255,
                (p.pixels[i + 1] ?? 0) + bright,
              );
              p.pixels[i + 2] = Math.min(
                255,
                (p.pixels[i + 2] ?? 0) + bright,
              );
            }
            if (Math.random() < 0.00015) {
              const len = 20 + Math.floor(Math.random() * 80);
              const bright = 20 + Math.random() * 25;
              for (let sx = 0; sx < len && x + sx < w; sx++) {
                const si = 4 * (y * w + (x + sx));
                p.pixels[si] = Math.min(255, (p.pixels[si] ?? 0) + bright);
                p.pixels[si + 1] = Math.min(
                  255,
                  (p.pixels[si + 1] ?? 0) + bright,
                );
                p.pixels[si + 2] = Math.min(
                  255,
                  (p.pixels[si + 2] ?? 0) + bright,
                );
              }
            }
            if (Math.random() < 0.0003) {
              const dark = 30 + Math.random() * 30;
              const radius = 1 + Math.floor(Math.random() * 2);
              for (let dy = -radius; dy <= radius; dy++) {
                for (let dx = -radius; dx <= radius; dx++) {
                  const nx = x + dx;
                  const ny = y + dy;
                  if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
                    const ni = 4 * (ny * w + nx);
                    p.pixels[ni] = Math.max(0, (p.pixels[ni] ?? 0) - dark);
                    p.pixels[ni + 1] = Math.max(
                      0,
                      (p.pixels[ni + 1] ?? 0) - dark,
                    );
                    p.pixels[ni + 2] = Math.max(
                      0,
                      (p.pixels[ni + 2] ?? 0) - dark,
                    );
                  }
                }
              }
            }
          }
        }
        p.updatePixels();
      },

      concrete() {
        p.loadPixels();
        const d = p.pixelDensity();
        const w = p.width * d;
        const h = p.height * d;
        const coarseScale = 0.02;
        const fineStrength = 15;
        const coarseStrength = 12;
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const i = 4 * (y * w + x);
            const coarse =
              (p.noise(x * coarseScale, y * coarseScale) - 0.5) *
              2 *
              coarseStrength;
            const fine = (Math.random() - 0.5) * fineStrength;
            const total = coarse + fine - 3;
            p.pixels[i] = (p.pixels[i] ?? 0) + total;
            p.pixels[i + 1] = (p.pixels[i + 1] ?? 0) + total;
            p.pixels[i + 2] = (p.pixels[i + 2] ?? 0) + total;
          }
        }
        p.updatePixels();
      },

      risograph() {
        p.loadPixels();
        const d = p.pixelDensity();
        const w = p.width * d;
        const h = p.height * d;
        const src = new Uint8ClampedArray(p.pixels);
        const rOff = { x: 1, y: 0 };
        const bOff = { x: -1, y: 1 };
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const i = 4 * (y * w + x);
            const rx = Math.min(w - 1, Math.max(0, x + rOff.x));
            const ry = Math.min(h - 1, Math.max(0, y + rOff.y));
            const bx = Math.min(w - 1, Math.max(0, x + bOff.x));
            const by = Math.min(h - 1, Math.max(0, y + bOff.y));
            p.pixels[i] = src[4 * (ry * w + rx)] ?? 0;
            p.pixels[i + 2] = src[4 * (by * w + bx) + 2] ?? 0;
            const streak =
              Math.sin(y * 0.3) * 3 + (Math.random() - 0.5) * 6;
            p.pixels[i] = (p.pixels[i] ?? 0) + streak;
            p.pixels[i + 1] = (p.pixels[i + 1] ?? 0) + streak;
            p.pixels[i + 2] = (p.pixels[i + 2] ?? 0) + streak;
            if (Math.random() < 0.0004) {
              const inkDark = 15 + Math.random() * 20;
              p.pixels[i] = (p.pixels[i] ?? 0) - inkDark;
              p.pixels[i + 1] = (p.pixels[i + 1] ?? 0) - inkDark;
              p.pixels[i + 2] = (p.pixels[i + 2] ?? 0) - inkDark;
            }
          }
        }
        p.updatePixels();
      },

      watercolor() {
        const d = p.pixelDensity();
        const w = p.width * d;
        const h = p.height * d;
        for (let pass = 0; pass < 2; pass++) {
          p.loadPixels();
          const src = new Uint8ClampedArray(p.pixels);
          for (let y = 1; y < h - 1; y++) {
            for (let x = 1; x < w - 1; x++) {
              const i = 4 * (y * w + x);
              const ox = Math.floor(Math.random() * 3) - 1;
              const oy = Math.floor(Math.random() * 3) - 1;
              const j = 4 * ((y + oy) * w + (x + ox));
              p.pixels[i] =
                (src[i] ?? 0) * 0.7 + (src[j] ?? 0) * 0.3;
              p.pixels[i + 1] =
                (src[i + 1] ?? 0) * 0.7 + (src[j + 1] ?? 0) * 0.3;
              p.pixels[i + 2] =
                (src[i + 2] ?? 0) * 0.7 + (src[j + 2] ?? 0) * 0.3;
            }
          }
          p.updatePixels();
        }
      },

      mezzotint() {
        p.loadPixels();
        const d = p.pixelDensity();
        const total = 4 * (p.width * d) * (p.height * d);
        const strength = 0.3;
        for (let i = 0; i < total; i += 4) {
          const lum =
            ((p.pixels[i] ?? 0) * 0.299 +
              (p.pixels[i + 1] ?? 0) * 0.587 +
              (p.pixels[i + 2] ?? 0) * 0.114) /
            255;
          if (Math.random() < (1.0 - lum) * 0.15) {
            const darken = (40 + Math.random() * 40) * strength;
            p.pixels[i] = Math.max(0, (p.pixels[i] ?? 0) - darken);
            p.pixels[i + 1] = Math.max(
              0,
              (p.pixels[i + 1] ?? 0) - darken,
            );
            p.pixels[i + 2] = Math.max(
              0,
              (p.pixels[i + 2] ?? 0) - darken,
            );
          } else if (Math.random() < lum * 0.08) {
            const lighten = (30 + Math.random() * 30) * strength;
            p.pixels[i] = Math.min(255, (p.pixels[i] ?? 0) + lighten);
            p.pixels[i + 1] = Math.min(
              255,
              (p.pixels[i + 1] ?? 0) + lighten,
            );
            p.pixels[i + 2] = Math.min(
              255,
              (p.pixels[i + 2] ?? 0) + lighten,
            );
          }
        }
        p.updatePixels();
      },

      scanlines() {
        p.loadPixels();
        const d = p.pixelDensity();
        const w = p.width * d;
        const h = p.height * d;
        const spacing = 3;
        const darken = 25;
        const wobble = 8;
        for (let y = 0; y < h; y++) {
          if (y % spacing !== 0) continue;
          const rowWobble = (Math.random() - 0.5) * wobble;
          for (let x = 0; x < w; x++) {
            const i = 4 * (y * w + x);
            const dark = darken + rowWobble;
            p.pixels[i] = Math.max(0, (p.pixels[i] ?? 0) - dark);
            p.pixels[i + 1] = Math.max(
              0,
              (p.pixels[i + 1] ?? 0) - dark,
            );
            p.pixels[i + 2] = Math.max(
              0,
              (p.pixels[i + 2] ?? 0) - dark,
            );
          }
        }
        p.updatePixels();
      },
    };

    // --- Spatial Hash ---

    class SpatialHash {
      cellSize: number;
      gridWidth: number;
      cells: Map<number, Segment[]>;

      constructor(cellSize: number, canvasSize: number) {
        this.cellSize = cellSize;
        this.gridWidth = Math.ceil(canvasSize / cellSize) + 1;
        this.cells = new Map();
      }

      _key(cx: number, cy: number): number {
        return cx + cy * this.gridWidth;
      }

      _cellCoords(x: number, y: number): { cx: number; cy: number } {
        return {
          cx: Math.floor(x / this.cellSize),
          cy: Math.floor(y / this.cellSize),
        };
      }

      insert(segment: Segment): void {
        const pad = segment.width / 2;
        const minX = Math.min(segment.x1, segment.x2) - pad;
        const maxX = Math.max(segment.x1, segment.x2) + pad;
        const minY = Math.min(segment.y1, segment.y2) - pad;
        const maxY = Math.max(segment.y1, segment.y2) + pad;

        const c0 = this._cellCoords(minX, minY);
        const c1 = this._cellCoords(maxX, maxY);

        for (let cy = c0.cy; cy <= c1.cy; cy++) {
          for (let cx = c0.cx; cx <= c1.cx; cx++) {
            const key = this._key(cx, cy);
            if (!this.cells.has(key)) this.cells.set(key, []);
            this.cells.get(key)!.push(segment);
          }
        }
      }

      query(x: number, y: number, radius: number): Segment[] {
        const results: Segment[] = [];
        const c0 = this._cellCoords(x - radius, y - radius);
        const c1 = this._cellCoords(x + radius, y + radius);

        const seen = new Set<Segment>();
        for (let cy = c0.cy; cy <= c1.cy; cy++) {
          for (let cx = c0.cx; cx <= c1.cx; cx++) {
            const key = this._key(cx, cy);
            const cell = this.cells.get(key);
            if (!cell) continue;
            for (const seg of cell) {
              if (!seen.has(seg)) {
                seen.add(seg);
                results.push(seg);
              }
            }
          }
        }
        return results;
      }

      clear(): void {
        this.cells.clear();
      }
    }

    // --- Collision Geometry ---

    function closestPointOnSegment(
      px: number,
      py: number,
      x1: number,
      y1: number,
      x2: number,
      y2: number,
    ): Point {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const lenSq = dx * dx + dy * dy;
      if (lenSq === 0) return { x: x1, y: y1 };
      let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
      t = Math.max(0, Math.min(1, t));
      return { x: x1 + t * dx, y: y1 + t * dy };
    }

    function segmentsIntersect(
      ax1: number,
      ay1: number,
      ax2: number,
      ay2: number,
      bx1: number,
      by1: number,
      bx2: number,
      by2: number,
    ): boolean {
      const d1 = (bx2 - bx1) * (ay1 - by1) - (by2 - by1) * (ax1 - bx1);
      const d2 = (bx2 - bx1) * (ay2 - by1) - (by2 - by1) * (ax2 - bx1);
      const d3 = (ax2 - ax1) * (by1 - ay1) - (ay2 - ay1) * (bx1 - ax1);
      const d4 = (ax2 - ax1) * (by2 - ay1) - (ay2 - ay1) * (bx2 - ax1);
      if (
        ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) &&
        ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))
      ) {
        return true;
      }
      return false;
    }

    function segmentToSegmentDist(
      ax1: number,
      ay1: number,
      ax2: number,
      ay2: number,
      bx1: number,
      by1: number,
      bx2: number,
      by2: number,
    ): number {
      if (segmentsIntersect(ax1, ay1, ax2, ay2, bx1, by1, bx2, by2))
        return 0;
      const d1 = pointToSegmentDistSq(ax1, ay1, bx1, by1, bx2, by2);
      const d2 = pointToSegmentDistSq(ax2, ay2, bx1, by1, bx2, by2);
      const d3 = pointToSegmentDistSq(bx1, by1, ax1, ay1, ax2, ay2);
      const d4 = pointToSegmentDistSq(bx2, by2, ax1, ay1, ax2, ay2);
      return Math.sqrt(Math.min(d1, d2, d3, d4));
    }

    function pointToSegmentDistSq(
      px: number,
      py: number,
      x1: number,
      y1: number,
      x2: number,
      y2: number,
    ): number {
      const cp = closestPointOnSegment(px, py, x1, y1, x2, y2);
      const dx = px - cp.x;
      const dy = py - cp.y;
      return dx * dx + dy * dy;
    }

    function checkCollision(
      newSeg: Segment,
      hash: SpatialHash,
      curveId: number,
    ): boolean {
      if (ps.collisionMode === 'anywhereGoes') return false;

      const queryRadius =
        ps.stepLength +
        newSeg.width / 2 +
        ps.collisionMargin +
        hash.cellSize;
      const midX = (newSeg.x1 + newSeg.x2) / 2;
      const midY = (newSeg.y1 + newSeg.y2) / 2;
      const nearby = hash.query(midX, midY, queryRadius);

      for (const other of nearby) {
        if (other.curveId === curveId) {
          const gap = Math.abs(
            (newSeg.segIndex ?? 0) - (other.segIndex ?? 0),
          );
          const minGap = Math.max(
            20,
            Math.ceil(newSeg.width / ps.stepLength) + 10,
          );
          if (gap < minGap) {
            if (
              newSeg.growDir !== undefined &&
              other.growDir !== undefined
            ) {
              let diff =
                Math.abs(newSeg.growDir - other.growDir) % (Math.PI * 2);
              if (diff > Math.PI) diff = Math.PI * 2 - diff;
              if (diff < Math.PI / 2) continue;
            } else {
              continue;
            }
          }
        }

        const dist = segmentToSegmentDist(
          newSeg.x1,
          newSeg.y1,
          newSeg.x2,
          newSeg.y2,
          other.x1,
          other.y1,
          other.x2,
          other.y2,
        );

        const adx = newSeg.x2 - newSeg.x1;
        const ady = newSeg.y2 - newSeg.y1;
        const bdx = other.x2 - other.x1;
        const bdy = other.y2 - other.y1;
        const alen = Math.sqrt(adx * adx + ady * ady) || 1;
        const blen = Math.sqrt(bdx * bdx + bdy * bdy) || 1;
        const dotDir = Math.abs(
          (adx * bdx + ady * bdy) / (alen * blen),
        );
        const crossFactor = 1 - dotDir;
        const hw1 = newSeg.width / 2;
        const hw2 = other.width / 2;
        const effectiveMargin = ps.collisionMode === 'relaxed' ? 0 : ps.collisionMargin;
        const minDist =
          effectiveMargin +
          hw1 +
          hw2 +
          crossFactor * Math.max(hw1, hw2) * 0.5;
        if (dist < minDist) return true;
      }
      return false;
    }

    function isPointInsideSafeBounds(pt: Point, curveWidth: number): boolean {
      const bounds = curveSafeBounds({
        canvasWidth: ps.canvasWidth,
        canvasHeight: ps.canvasHeight,
        borderWidth: ps.borderWidth,
        marginInset: ps.marginInset,
        edgeBleed: ps.edgeBleed,
        stepLength: ps.stepLength,
        curveWidth,
      });

      return (
        pt.x >= bounds.minX &&
        pt.x <= bounds.maxX &&
        pt.y >= bounds.minY &&
        pt.y <= bounds.maxY
      );
    }

    function isPointNearSafeBoundary(pt: Point, curveWidth: number): boolean {
      const inset = curveSafeInset(
        ps.borderWidth,
        ps.marginInset,
        ps.edgeBleed,
        ps.stepLength,
        curveWidth,
      );

      return (
        pt.x <= inset ||
        pt.x >= ps.canvasWidth - inset ||
        pt.y <= inset ||
        pt.y >= ps.canvasHeight - inset
      );
    }

    // --- Curve Class ---

    class Curve {
      points: Point[];
      width: number;
      id: number;
      alive: boolean;
      segCounter: number;
      segmentRanges: SegmentRange[];
      segmentColorSamples: number[][];

      constructor(startX: number, startY: number, curveWidth: number, id: number) {
        this.points = [{ x: startX, y: startY }];
        this.width = curveWidth;
        this.id = id;
        this.alive = true;
        this.segCounter = 0;
        this.segmentRanges = [];
        this.segmentColorSamples = [];
      }

      grow(): boolean {
        if (!this.alive) return false;

        const last = this.points[this.points.length - 1]!;
        const angle = getFlowAngle(last.x, last.y);
        const nx = last.x + p.cos(angle) * ps.stepLength;
        const ny = last.y + p.sin(angle) * ps.stepLength;

        if (!isPointInsideSafeBounds({ x: nx, y: ny }, this.width)) {
          this.alive = false;
          return false;
        }

        if (!fieldHasNoSingularities() && !isFieldCoherent(nx, ny)) {
          this.alive = false;
          return false;
        }

        {
          const travelAngle = p.atan2(ny - last.y, nx - last.x);
          const fieldAtNew = getFlowAngle(nx, ny);
          let diff = p.abs(travelAngle - fieldAtNew);
          if (diff > p.PI) diff = p.TWO_PI - diff;
          if (diff > p.HALF_PI) {
            this.alive = false;
            return false;
          }
        }

        if (this.points.length >= 2) {
          const prev = this.points[this.points.length - 2]!;
          const prevAngle = p.atan2(last.y - prev.y, last.x - prev.x);
          const newAngle = p.atan2(ny - last.y, nx - last.x);
          let diff = p.abs(newAngle - prevAngle);
          if (diff > p.PI) diff = p.TWO_PI - diff;
          if (diff > p.HALF_PI) {
            this.alive = false;
            return false;
          }

          if (diff > 0.001) {
            const r = ps.stepLength / diff;
            if (r < this.width / 2) {
              this.alive = false;
              return false;
            }
          }
        }

        const newSeg: Segment = {
          x1: last.x,
          y1: last.y,
          x2: nx,
          y2: ny,
          width: this.width,
          curveId: this.id,
          segIndex: this.segCounter,
          growDir: Math.atan2(ny - last.y, nx - last.x),
        };

        if (spatialHash && checkCollision(newSeg, spatialHash, this.id)) {
          this.alive = false;
          return false;
        }

        this.points.push({ x: nx, y: ny });
        this.segCounter++;

        if (spatialHash) spatialHash.insert(newSeg);

        return true;
      }

      growBackward(): boolean {
        if (!this.alive) return false;

        const first = this.points[0]!;
        const angle = getFlowAngle(first.x, first.y);
        const nx = first.x - p.cos(angle) * ps.stepLength;
        const ny = first.y - p.sin(angle) * ps.stepLength;

        if (!isPointInsideSafeBounds({ x: nx, y: ny }, this.width)) {
          this.alive = false;
          return false;
        }

        if (!fieldHasNoSingularities() && !isFieldCoherent(nx, ny)) {
          this.alive = false;
          return false;
        }

        {
          const fieldAtNew = getFlowAngle(nx, ny);
          const forwardAngle = p.atan2(first.y - ny, first.x - nx);
          let diff = p.abs(fieldAtNew - forwardAngle);
          if (diff > p.PI) diff = p.TWO_PI - diff;
          if (diff > p.HALF_PI) {
            this.alive = false;
            return false;
          }
        }

        if (this.points.length >= 2) {
          const second = this.points[1]!;
          const prevAngle = p.atan2(
            second.y - first.y,
            second.x - first.x,
          );
          const newAngle = p.atan2(first.y - ny, first.x - nx);
          let diff = p.abs(newAngle - prevAngle);
          if (diff > p.PI) diff = p.TWO_PI - diff;
          if (diff > p.HALF_PI) {
            this.alive = false;
            return false;
          }

          if (diff > 0.001) {
            const r = ps.stepLength / diff;
            if (r < this.width / 2) {
              this.alive = false;
              return false;
            }
          }
        }

        this.segCounter--;
        const newSeg: Segment = {
          x1: nx,
          y1: ny,
          x2: first.x,
          y2: first.y,
          width: this.width,
          curveId: this.id,
          segIndex: this.segCounter,
          growDir: Math.atan2(first.y - ny, first.x - nx),
        };

        if (spatialHash && checkCollision(newSeg, spatialHash, this.id)) {
          this.alive = false;
          return false;
        }

        this.points.unshift({ x: nx, y: ny });

        if (spatialHash) spatialHash.insert(newSeg);

        return true;
      }

      smoothedPoints(): Point[] {
        let pts = this.points;
        if (pts.length < 5) return pts;

        const angDiff = (a: number, b: number): number => {
          let d = Math.abs(a - b) % (Math.PI * 2);
          return d > Math.PI ? Math.PI * 2 - d : d;
        };
        const segAngle = (i: number): number => {
          const a = pts[i];
          const b = pts[i + 1];
          if (!a || !b) return 0;
          return Math.atan2(b.y - a.y, b.x - a.x);
        };

        const TRIM_THRESH = Math.PI / 4;
        let start = 0;
        let end = pts.length - 1;

        while (start + 2 < end) {
          if (angDiff(segAngle(start), segAngle(start + 1)) > TRIM_THRESH)
            start++;
          else break;
        }
        while (end - 2 > start) {
          if (angDiff(segAngle(end - 2), segAngle(end - 1)) > TRIM_THRESH)
            end--;
          else break;
        }

        pts = pts.slice(start, end + 1);
        if (pts.length < 3) return pts;

        const clamp = (i: number): Point =>
          pts[Math.max(0, Math.min(pts.length - 1, i))]!;
        const smoothed: Point[] = [];
        for (let i = 0; i < pts.length; i++) {
          smoothed.push({
            x:
              (clamp(i - 2).x +
                clamp(i - 1).x * 2 +
                clamp(i).x * 3 +
                clamp(i + 1).x * 2 +
                clamp(i + 2).x) /
              9,
            y:
              (clamp(i - 2).y +
                clamp(i - 1).y * 2 +
                clamp(i).y * 3 +
                clamp(i + 1).y * 2 +
                clamp(i + 2).y) /
              9,
          });
        }
        return smoothed;
      }

      computeNormals(): Point[] {
        const pts = this.smoothedPoints();
        const normals: Point[] = [];

        for (let i = 0; i < pts.length; i++) {
          let nx: number;
          let ny: number;

          if (i === 0) {
            const pt0 = pts[0]!;
            const pt1 = pts[1]!;
            const dx = pt1.x - pt0.x;
            const dy = pt1.y - pt0.y;
            const len = Math.sqrt(dx * dx + dy * dy) || 1;
            nx = -dy / len;
            ny = dx / len;
          } else if (i === pts.length - 1) {
            const ptPrev = pts[i - 1]!;
            const ptCur = pts[i]!;
            const dx = ptCur.x - ptPrev.x;
            const dy = ptCur.y - ptPrev.y;
            const len = Math.sqrt(dx * dx + dy * dy) || 1;
            nx = -dy / len;
            ny = dx / len;
          } else {
            const ptPrev = pts[i - 1]!;
            const ptCur = pts[i]!;
            const ptNext = pts[i + 1]!;

            const dx1 = ptCur.x - ptPrev.x;
            const dy1 = ptCur.y - ptPrev.y;
            const len1 = Math.sqrt(dx1 * dx1 + dy1 * dy1) || 1;
            const nx1 = -dy1 / len1;
            const ny1 = dx1 / len1;

            const dx2 = ptNext.x - ptCur.x;
            const dy2 = ptNext.y - ptCur.y;
            const len2 = Math.sqrt(dx2 * dx2 + dy2 * dy2) || 1;
            const nx2 = -dy2 / len2;
            const ny2 = dx2 / len2;

            nx = (nx1 + nx2) / 2;
            ny = (ny1 + ny2) / 2;
            const nlen = Math.sqrt(nx * nx + ny * ny) || 1;
            nx /= nlen;
            ny /= nlen;

            const dot = nx1 * nx + ny1 * ny;
            if (dot < 0.5) {
              nx = nx1;
              ny = ny1;
            }
          }

          normals.push({ x: nx, y: ny });
        }

        return normals;
      }

      computeEdges(): { topEdge: Point[]; bottomEdge: Point[] } {
        const pts = this.smoothedPoints();
        const normals = this.computeNormals();
        const halfW = this.width / 2;
        const topEdge: Point[] = [];
        const bottomEdge: Point[] = [];

        for (let i = 0; i < pts.length; i++) {
          const pt = pts[i]!;
          const nm = normals[i]!;
          let boil = 0;
          if (ps.boilAmount > 0) {
            boil =
              (p.noise(i * 0.15, this.id * 7.3) - 0.5) * ps.boilAmount;
          }
          const hw = halfW + boil;

          topEdge.push({
            x: pt.x + nm.x * hw,
            y: pt.y + nm.y * hw,
          });
          bottomEdge.push({
            x: pt.x - nm.x * hw,
            y: pt.y - nm.y * hw,
          });
        }

        return { topEdge, bottomEdge };
      }

      display(): void {
        if (this.points.length < 2) return;

        if (activeRenderMode === 'outline') {
          this.displayOutline();
        } else if (activeRenderMode === 'brush') {
          this.displayBrush();
        } else if (activeRenderMode === 'strands') {
          this.displayStrands();
        } else if (activeRenderMode === 'dots') {
          this.displayDots();
        } else {
          this.displayFilledSegments();
        }
      }

      displayDots(): void {
        const renderChunks = buildRenderChunks(this);
        if (renderChunks.length === 0) return;
        const pts = this.smoothedPoints();
        p.noStroke();

        const spacing = this.width;
        let distSinceLast = spacing;

        const chunkOf = new Array<number>(pts.length).fill(-1);
        for (let c = 0; c < renderChunks.length; c++) {
          const chunk = renderChunks[c]!;
          for (let i = chunk.startIdx; i <= chunk.endIdx; i++)
            chunkOf[i] = c;
        }

        for (let i = 0; i < pts.length; i++) {
          if ((chunkOf[i] ?? -1) === -1) continue;
          if (i > 0) {
            const prev = pts[i - 1]!;
            const cur = pts[i]!;
            const dx = cur.x - prev.x;
            const dy = cur.y - prev.y;
            distSinceLast += Math.sqrt(dx * dx + dy * dy);
          }
          if (distSinceLast >= spacing) {
            const cIdx = chunkOf[i]!;
            const chunk = renderChunks[cIdx]!;
            const pt = pts[i]!;
            p.noStroke();
            p.fill(chunk.color);
            p.circle(pt.x, pt.y, this.width);
            distSinceLast = 0;
          }
        }
      }

      displayFilledSegments(): void {
        const { topEdge, bottomEdge } = this.computeEdges();
        const renderChunks = buildRenderChunks(this);

        if (ps.edgeStrokeWeight > 0) {
          p.stroke(0, 0, 0, ps.edgeStrokeOpacity * 2.55);
          p.strokeWeight(ps.edgeStrokeWeight);
        } else {
          p.noStroke();
        }

        if (renderChunks.length === 0) {
          p.fill(30, 30, 30);
          p.beginShape();
          for (const pt of topEdge) p.vertex(pt.x, pt.y);
          for (let i = bottomEdge.length - 1; i >= 0; i--)
            p.vertex(bottomEdge[i]!.x, bottomEdge[i]!.y);
          p.endShape(p.CLOSE);
          return;
        }

        for (const chunk of renderChunks) {
          p.fill(chunk.color);
          p.beginShape();
          for (let i = chunk.startIdx; i <= chunk.endIdx; i++) {
            p.vertex(topEdge[i]!.x, topEdge[i]!.y);
          }
          for (let i = chunk.endIdx; i >= chunk.startIdx; i--) {
            p.vertex(bottomEdge[i]!.x, bottomEdge[i]!.y);
          }
          p.endShape(p.CLOSE);
        }
      }

      displayOutline(): void {
        const { topEdge, bottomEdge } = this.computeEdges();
        const renderChunks = buildRenderChunks(this);
        const sw = Math.max(1, this.width * 0.04);

        p.noFill();

        if (renderChunks.length === 0) {
          p.stroke(30, 30, 30);
          p.strokeWeight(sw);
          p.beginShape();
          for (const pt of topEdge) p.vertex(pt.x, pt.y);
          for (let i = bottomEdge.length - 1; i >= 0; i--)
            p.vertex(bottomEdge[i]!.x, bottomEdge[i]!.y);
          p.endShape(p.CLOSE);
          return;
        }

        for (const chunk of renderChunks) {
          p.stroke(chunk.color);
          p.strokeWeight(sw);
          p.beginShape();
          for (let i = chunk.startIdx; i <= chunk.endIdx; i++) {
            p.vertex(topEdge[i]!.x, topEdge[i]!.y);
          }
          for (let i = chunk.endIdx; i >= chunk.startIdx; i--) {
            p.vertex(bottomEdge[i]!.x, bottomEdge[i]!.y);
          }
          p.endShape(p.CLOSE);
        }
      }

      displayStrands(): void {
        const pts = this.smoothedPoints();
        const normals = this.computeNormals();
        const halfW = this.width / 2;
        const numStrokes = Math.max(
          3,
          Math.floor(this.width * ps.brushDensity),
        );
        const renderChunks = buildRenderChunks(this);

        if (renderChunks.length === 0) return;

        for (const chunk of renderChunks) {
          const col = p.color(chunk.color);
          col.setAlpha(ps.brushOpacity * 2.55);
          p.stroke(col);
          p.strokeWeight(1);
          p.noFill();

          for (let s = 0; s < numStrokes; s++) {
            const t = (s / (numStrokes - 1)) * 2 - 1;
            const offset = t * halfW;

            p.beginShape();
            for (let i = chunk.startIdx; i <= chunk.endIdx; i++) {
              const pt = pts[i]!;
              const nm = normals[i]!;
              const noiseVal =
                (p.noise(i * 0.08, s * 0.3, this.id * 5.7) - 0.5) *
                ps.brushNoise;
              const totalOffset = offset + noiseVal;
              const x = pt.x + nm.x * totalOffset;
              const y = pt.y + nm.y * totalOffset;
              p.vertex(x, y);
            }
            p.endShape();
          }
        }
      }

      displayBrush(): void {
        const { topEdge, bottomEdge } = this.computeEdges();
        const renderChunks = buildRenderChunks(this);

        if (renderChunks.length === 0) return;

        const brushColor = renderChunks[0]?.color ?? '#000000';
        const lineDensity = ps.brushDensity;
        const spanJitter = ps.brushSpanJitter;
        const boilAmount = ps.brushBoil;
        const noiseFrequency = Math.max(0.25, ps.brushNoise / 4);

        for (const chunk of renderChunks) {
          const col = p.color(brushColor);
          col.setAlpha(ps.brushOpacity * 2.55);
          p.stroke(col);
          p.strokeWeight(1);
          p.noFill();

          const topSegment = topEdge.slice(chunk.startIdx, chunk.endIdx + 1);
          const bottomSegment = bottomEdge.slice(chunk.startIdx, chunk.endIdx + 1);
          const topLen = polylineLength(topSegment);
          const botLen = polylineLength(bottomSegment);
          const strokeSeed = ps.seed * 1000 + this.id * 97 + chunk.startIdx * 17 + chunk.endIdx * 19;
          const lineSpecs = createSoftShapeLineSpecs({
            halfWidth: this.width / 2,
            curveLength: topLen,
            canvasWidth: ps.canvasWidth,
            density: lineDensity,
            spanJitter,
            seed: strokeSeed,
          });
          const noiseOff = deterministicUnit(strokeSeed + 1001) * 10000;

          for (const spec of lineSpecs) {
            const pathPts = buildSoftShapePolylinePoints(
              spec,
              topSegment,
              bottomSegment,
              topLen,
              botLen,
              noiseOff,
              boilAmount,
              noiseFrequency,
            );
            if (pathPts.length < 3) continue;
            p.beginShape();
            for (const pt of pathPts) p.vertex(pt.x, pt.y);
            p.endShape();
          }
        }
      }
    }

    // --- Curve Generation helpers ---

    function randomWidth(): number {
      if (ps.uniformWidth) return ps.uniformWidthValue;
      const t = skewedRandomWith(() => p.random(), ps.widthSkew);
      return ps.minWidth + t * (ps.maxWidth - ps.minWidth);
    }

    function fieldHasNoSingularities(): boolean {
      return ps.fieldLayers.every(
        (l: FieldLayer) =>
          FIELD_DEFS[l.type as FieldType] &&
          FIELD_DEFS[l.type as FieldType]!.noSingularities === true,
      );
    }

    function isFieldCoherent(x: number, y: number): boolean {
      const center = getFlowAngle(x, y);
      const r = ps.stepLength * 2;
      const samples = [
        getFlowAngle(x + r, y),
        getFlowAngle(x - r, y),
        getFlowAngle(x, y + r),
        getFlowAngle(x, y - r),
      ];
      for (const s of samples) {
        let diff = p.abs(s - center);
        if (diff > p.PI) diff = p.TWO_PI - diff;
        if (diff > p.HALF_PI) return false;
      }
      return true;
    }

    function isFieldCoherentDeep(x: number, y: number): boolean {
      const center = getFlowAngle(x, y);
      const radii = [
        ps.stepLength,
        ps.stepLength * 3,
        ps.stepLength * 6,
      ];
      for (const r of radii) {
        const samples = [
          getFlowAngle(x + r, y),
          getFlowAngle(x - r, y),
          getFlowAngle(x, y + r),
          getFlowAngle(x, y - r),
        ];
        for (const s of samples) {
          let diff = p.abs(s - center);
          if (diff > p.PI) diff = p.TWO_PI - diff;
          if (diff > p.HALF_PI) return false;
        }
      }
      return true;
    }

    function testGrow(
      startX: number,
      startY: number,
      curveWidth: number,
      curveId: number,
    ): boolean {
      if (
        !fieldHasNoSingularities() &&
        !isFieldCoherentDeep(startX, startY)
      )
        return false;

      const points: Point[] = [{ x: startX, y: startY }];

      for (let step = 0; step < ps.minCurveLength; step++) {
        const last = points[points.length - 1]!;
        const angle = getFlowAngle(last.x, last.y);
        const nx = last.x + p.cos(angle) * ps.stepLength;
        const ny = last.y + p.sin(angle) * ps.stepLength;

        if (!isPointInsideSafeBounds({ x: nx, y: ny }, curveWidth)) {
          return false;
        }

        if (points.length >= 2) {
          const prev = points[points.length - 2]!;
          const prevAngle = p.atan2(last.y - prev.y, last.x - prev.x);
          const newAngle = p.atan2(ny - last.y, nx - last.x);
          let diff = p.abs(newAngle - prevAngle);
          if (diff > p.PI) diff = p.TWO_PI - diff;
          if (diff > p.PI * 0.7) return false;
        }

        const seg: Segment = {
          x1: last.x,
          y1: last.y,
          x2: nx,
          y2: ny,
          width: curveWidth,
          curveId: curveId,
        };
        if (spatialHash && checkCollision(seg, spatialHash, curveId)) {
          return false;
        }

        points.push({ x: nx, y: ny });
      }
      return true;
    }

    function generateCurves(): void {
      curves = [];
      spatialHash = new SpatialHash(
        150,
        Math.max(ps.canvasWidth, ps.canvasHeight),
      );

      let curveId = 0;
      let consecutiveFailures = 0;
      let totalAttempts = 0;
      const startTime = Date.now();

      while (consecutiveFailures < ps.maxSpawnAttempts) {
        if (Date.now() - startTime > ps.maxGenerationTime) break;
        if (++totalAttempts > ps.maxSpawnAttempts) break;
        const w = randomWidth();
        const bounds = curveSafeBounds({
          canvasWidth: ps.canvasWidth,
          canvasHeight: ps.canvasHeight,
          borderWidth: ps.borderWidth,
          marginInset: ps.marginInset,
          edgeBleed: ps.edgeBleed,
          stepLength: ps.stepLength,
          curveWidth: w,
        });

        if (bounds.minX >= bounds.maxX || bounds.minY >= bounds.maxY) {
          break;
        }

        const x = p.random(bounds.minX, bounds.maxX);
        const y = p.random(bounds.minY, bounds.maxY);

        if (!testGrow(x, y, w, curveId)) {
          consecutiveFailures++;
          continue;
        }

        const curve = new Curve(x, y, w, curveId);

        for (let step = 0; step < ps.maxSteps; step++) {
          if (!curve.grow()) break;
        }

        curve.alive = true;
        for (let step = 0; step < ps.maxSteps; step++) {
          if (!curve.growBackward()) break;
        }

        const firstPt = curve.points[0];
        const lastPt = curve.points[curve.points.length - 1];
        const touchesBorder =
          (firstPt !== undefined && isPointNearSafeBoundary(firstPt, curve.width)) ||
          (lastPt !== undefined && isPointNearSafeBoundary(lastPt, curve.width));

        if (
          curve.points.length >= ps.minCurveLength ||
          touchesBorder
        ) {
          curves.push(curve);
        }

        curveId++;
        consecutiveFailures = 0;
      }
    }

    function buildShapeGeometry(): Curve[] {
      generateCurves();
      return curves;
    }

    function buildSegmentation(curvesToSegment: Curve[]): void {
      if (ps.sortByWidth) {
        curvesToSegment.sort((a, b) => b.width - a.width);
      }

      p.randomSeed(ps.seed + 1);
      for (const curve of curvesToSegment) {
        assignSegmentRanges(curve);
        captureRenderSamples(curve);
      }
    }

    function renderComposition(curvesToRender: Curve[]): void {
      for (const curve of curvesToRender) {
        curve.display();
      }
    }

    function buildSoftShapePolylinePoints(
      spec: SoftShapeLineSpec,
      topSegment: Point[],
      bottomSegment: Point[],
      topLen: number,
      botLen: number,
      noiseOff: number,
      boilAmount: number,
      noiseFrequency: number,
    ): Point[] {
      if (topSegment.length < 2 || bottomSegment.length < 2) return [];

      const points: Point[] = [];
      const crossAmplitude = 0.15 * (0.5 + boilAmount);
      for (let a = spec.tStart; a < spec.tEnd; a += 0.01) {
        const nv = p.noise(
          4 * (a * (topLen / Math.max(1, ps.canvasWidth * 0.25))) + noiseOff,
          1.5 * spec.t * noiseFrequency,
        );
        const tCross = spec.t + crossAmplitude * (0.5 - nv);
        const top = lerpPolyline(topSegment, a, topLen);
        const bottom = lerpPolyline(bottomSegment, a, botLen);
        points.push({
          x: p.lerp(top.x, bottom.x, tCross),
          y: p.lerp(top.y, bottom.y, tCross),
        });
      }

      return points;
    }

    function beginAppearance(bg: string): void {
      p.background(bg);
    }

    function finishAppearance(bg: string): void {
      if (ps.borderWidth > 0) {
        const bw = ps.borderWidth;
        p.noStroke();
        p.fill(bg);
        p.rect(0, 0, ps.canvasWidth, bw);
        p.rect(0, ps.canvasHeight - bw, ps.canvasWidth, bw);
        p.rect(0, 0, bw, ps.canvasHeight);
        p.rect(ps.canvasWidth - bw, 0, bw, ps.canvasHeight);
      }

      if (ps.texture !== 'none') {
        applyTexture();
      }
    }

    // --- SVG Export ---

    function svgPolygonPoints(
      topEdge: Point[],
      bottomEdge: Point[],
      startIdx: number,
      endIdx: number,
    ): string {
      const pts: string[] = [];
      for (let i = startIdx; i <= endIdx; i++) {
        const pt = topEdge[i]!;
        pts.push(`${pt.x.toFixed(2)},${pt.y.toFixed(2)}`);
      }
      for (let i = endIdx; i >= startIdx; i--) {
        const pt = bottomEdge[i]!;
        pts.push(`${pt.x.toFixed(2)},${pt.y.toFixed(2)}`);
      }
      return pts.join(' ');
    }

    function svgExportSuperBlocks(svgParts: string[], curve: Curve): void {
      const { topEdge, bottomEdge } = curve.computeEdges();
      const renderChunks = buildRenderChunks(curve);
      const strokeAttr =
        ps.edgeStrokeWeight > 0
          ? ` stroke="rgba(0,0,0,${(ps.edgeStrokeOpacity / 100).toFixed(2)})" stroke-width="${ps.edgeStrokeWeight}"`
          : '';

      if (renderChunks.length === 0) {
        const pts = svgPolygonPoints(
          topEdge,
          bottomEdge,
          0,
          topEdge.length - 1,
        );
        svgParts.push(
          `<polygon points="${pts}" fill="#1e1e1e"${strokeAttr}/>`,
        );
        return;
      }
      for (const chunk of renderChunks) {
        const pts = svgPolygonPoints(
          topEdge,
          bottomEdge,
          chunk.startIdx,
          chunk.endIdx,
        );
        svgParts.push(
          `<polygon points="${pts}" fill="${chunk.color}"${strokeAttr}/>`,
        );
      }
    }

    function svgExportOutline(svgParts: string[], curve: Curve): void {
      const { topEdge, bottomEdge } = curve.computeEdges();
      const renderChunks = buildRenderChunks(curve);
      const sw = Math.max(1, curve.width * 0.04).toFixed(2);

      if (renderChunks.length === 0) {
        const pts = svgPolygonPoints(
          topEdge,
          bottomEdge,
          0,
          topEdge.length - 1,
        );
        svgParts.push(
          `<polygon points="${pts}" fill="none" stroke="#1e1e1e" stroke-width="${sw}"/>`,
        );
        return;
      }
      for (const chunk of renderChunks) {
        const pts = svgPolygonPoints(
          topEdge,
          bottomEdge,
          chunk.startIdx,
          chunk.endIdx,
        );
        svgParts.push(
          `<polygon points="${pts}" fill="none" stroke="${chunk.color}" stroke-width="${sw}"/>`,
        );
      }
    }

    function svgExportStrands(svgParts: string[], curve: Curve): void {
      const pts = curve.points;
      const normals = curve.computeNormals();
      const halfW = curve.width / 2;
      const renderChunks = buildRenderChunks(curve);
      const numStrokes = Math.max(
        3,
        Math.floor(curve.width * ps.brushDensity),
      );

      if (renderChunks.length === 0) return;

      for (const chunk of renderChunks) {
        const col = chunk.color;
        for (let s = 0; s < numStrokes; s++) {
          const t = (s / (numStrokes - 1)) * 2 - 1;
          const offset = t * halfW;
          const pathPts: string[] = [];
          for (let i = chunk.startIdx; i <= chunk.endIdx; i++) {
            const pt = pts[i]!;
            const nm = normals[i]!;
            const noiseVal =
              (p.noise(i * 0.08, s * 0.3, curve.id * 5.7) - 0.5) *
              ps.brushNoise;
            const totalOffset = offset + noiseVal;
            const x = pt.x + nm.x * totalOffset;
            const y = pt.y + nm.y * totalOffset;
            pathPts.push(`${x.toFixed(2)},${y.toFixed(2)}`);
          }
          svgParts.push(
            `<polyline points="${pathPts.join(' ')}" fill="none" stroke="${col}" stroke-opacity="${(ps.brushOpacity / 100).toFixed(2)}" stroke-width="1"/>`,
          );
        }
      }
    }

    function svgExportBrush(svgParts: string[], curve: Curve): void {
      const { topEdge, bottomEdge } = curve.computeEdges();
      const renderChunks = buildRenderChunks(curve);

      if (renderChunks.length === 0) return;

      const brushColor = renderChunks[0]?.color ?? '#000000';
      const lineDensity = ps.brushDensity;
      const spanJitter = ps.brushSpanJitter;
      const boilAmount = ps.brushBoil;
      const noiseFrequency = Math.max(0.25, ps.brushNoise / 4);

      for (const chunk of renderChunks) {
        const strokeSeed = ps.seed * 1000 + curve.id * 97 + chunk.startIdx * 17 + chunk.endIdx * 19;
        const topSegment = topEdge.slice(chunk.startIdx, chunk.endIdx + 1);
        const bottomSegment = bottomEdge.slice(chunk.startIdx, chunk.endIdx + 1);
        const topLen = polylineLength(topSegment);
        const botLen = polylineLength(bottomSegment);
        const lineSpecs = createSoftShapeLineSpecs({
          halfWidth: curve.width / 2,
          curveLength: topLen,
          canvasWidth: ps.canvasWidth,
          density: lineDensity,
          spanJitter,
          seed: strokeSeed,
        });
        const noiseOff = deterministicUnit(strokeSeed + 1001) * 10000;

        for (const spec of lineSpecs) {
          const pathPts = buildSoftShapePolylinePoints(
            spec,
            topSegment,
            bottomSegment,
            topLen,
            botLen,
            noiseOff,
            boilAmount,
            noiseFrequency,
          );
          if (pathPts.length < 3) continue;
          svgParts.push(
            `<polyline points="${pathPts.map((pt) => `${pt.x.toFixed(2)},${pt.y.toFixed(2)}`).join(' ')}" fill="none" stroke="${brushColor}" stroke-opacity="${(ps.brushOpacity / 100).toFixed(2)}" stroke-width="1"/>`,
          );
        }
      }
    }

    function exportSVG(): void {
      const size = { w: ps.canvasWidth, h: ps.canvasHeight };
      const svgParts: string[] = [];
      svgParts.push(
        `<svg xmlns="http://www.w3.org/2000/svg" width="${size.w}" height="${size.h}" viewBox="0 0 ${size.w} ${size.h}">`,
      );
      const svgBg = resolveBackground(currentPalette!);
      svgParts.push(
        `<rect width="${size.w}" height="${size.h}" fill="${svgBg}"/>`,
      );

      for (const curve of curves) {
        if (curve.points.length < 2) continue;

        if (activeRenderMode === 'brush') {
          svgExportBrush(svgParts, curve);
        } else if (activeRenderMode === 'strands') {
          svgExportStrands(svgParts, curve);
        } else if (activeRenderMode === 'outline') {
          svgExportOutline(svgParts, curve);
        } else {
          svgExportSuperBlocks(svgParts, curve);
        }
      }

      if (ps.borderWidth > 0) {
        const bw = ps.borderWidth;
        const bg = svgBg;
        const w = size.w;
        const h = size.h;
        svgParts.push(
          `<rect x="0" y="0" width="${w}" height="${bw}" fill="${bg}"/>`,
        );
        svgParts.push(
          `<rect x="0" y="${h - bw}" width="${w}" height="${bw}" fill="${bg}"/>`,
        );
        svgParts.push(
          `<rect x="0" y="0" width="${bw}" height="${h}" fill="${bg}"/>`,
        );
        svgParts.push(
          `<rect x="${w - bw}" y="0" width="${bw}" height="${h}" fill="${bg}"/>`,
        );
      }

      svgParts.push('</svg>');
      const blob = new Blob([svgParts.join('\n')], {
        type: 'image/svg+xml',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `fidenza-${ps.seed}.svg`;
      a.click();
      URL.revokeObjectURL(url);
    }


    // --- Render ---

    function render(): void {
      currentPalette = getPalette(ps.paletteKey);
      const bg = resolveBackground(currentPalette);

      beginAppearance(bg);

      if (activeRenderMode === 'flowField') {
        drawFlowFieldDebug();
        p.noLoop();
        return;
      }

      curves = buildShapeGeometry();
      buildSegmentation(curves);
      renderComposition(curves);
      finishAppearance(bg);

      p.noLoop();
    }

    // --- p5 lifecycle ---

    p.setup = (): void => {
      const canvas = p.createCanvas(ps.canvasWidth, ps.canvasHeight);
      canvas.parent(container);
      p.noLoop();
      p.randomSeed(ps.seed);
      p.noiseSeed(ps.seed);

      computeFlowField();
      render();
    };

    p.draw = (): void => {
      // draw is called once because noLoop() is set in setup and at end of render
    };

    exportSVGRef = exportSVG;
  };

  p5Instance = new p5(sketch);

  return {
    destroy(): void {
      p5Instance?.remove();
      p5Instance = null;
    },
    exportSvg() { exportSVGRef?.(); },
  };
}
