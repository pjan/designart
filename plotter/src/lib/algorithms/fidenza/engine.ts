/* eslint-disable @typescript-eslint/no-non-null-assertion --
   Pixel array accesses (p.pixels[i]) and p5 rendering infrastructure are
   guaranteed non-null at runtime — p5 initialises the pixels array to a
   correctly-sized Uint8ClampedArray before any texture function runs.
   Fixing all occurrences with `?? 0` would add noise without safety benefit. */
/* eslint-disable prefer-const -- ported from JS source; some variables are
   declared with let following the original pattern even when not reassigned */
import p5 from 'p5';
import {
  aabbForSegment,
  distSegmentToSegmentXY,
  segmentsProperlyIntersectXY,
} from '$lib/geometry';
import { createRandomRoot, type RandomStream } from '$lib/random';
import { scalarFieldFromSampler } from '$lib/scalarfield';
import {
  pointAtDistance,
  polylineLength as measurePolylineLength,
} from '$lib/paths';
import {
  buildRibbonGeometry,
  createSegmentRanges,
  ribbonSafeBounds,
  ribbonSafeInset,
  type SegmentRange,
} from '$lib/ribbons';
import {
  applyMaterialPreset,
  applyMaterialTransform,
  materialPreset,
  type MaterialRuntime,
  type MaterialTransformConfig,
  type RgbaBuffer,
} from '$lib/materials';
import {
  type FidenzaParams,
  type FidenzaRenderMode,
  type FieldType,
  type FieldLayer,
  type TextureType,
} from './params.ts';
import type { SketchInstance } from '$algorithms/types.ts';
import {
  buildLayeredFn,
  buildField,
  sampleField,
  applySymmetry,
  FIELD_TYPE_FLAGS,
  applyIntegrationModifiers,
  defaultIntegrationModifiers,
  SpatialHash,
  type FieldEvalContext,
  type ComputedField,
  type SymmetryMode,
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


interface EngineRuntimeParams {
  seed: number;
  segmentationSeed: number;
  renderingSeed: number;
  appearanceSeed: number;
  canvasWidth: number;
  canvasHeight: number;
  borderWidth: number;
  fieldLayers: FieldLayer[];
  symmetryMode: SymmetryMode;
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
  scalePreset: FidenzaParams['shape']['scalePreset'];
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
  return ribbonSafeInset({
    borderWidth,
    marginInset,
    edgeBleed,
    stepLength,
    width: curveWidth,
  });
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

export function captureColorSamples(palette: FidenzaPalette, rnd: () => number): number[] {
  if (palette.pickColorFn) {
    // Generative palettes (e.g. partyTime) draw multiple randoms per colour.
    // Capture all of them by intercepting the rnd calls.
    const samples: number[] = [];
    palette.pickColorFn(() => { const v = rnd(); samples.push(v); return v; });
    return samples;
  }
  // Standard weighted palette: one random per colour pick.
  return [rnd()];
}

export function resolveColorFromSamples(
  palette: FidenzaPalette,
  samples: readonly number[],
  bgHsl: FidenzaHslColor | null = null,
  curveWidthPx = 0,
  outlined = false,
): string {
  // Replay the captured randoms through a deterministic rnd.
  let index = 0;
  const replayRnd = () => samples[index++] ?? 0;
  const hsl = pickPaletteColor(palette, replayRnd, bgHsl, curveWidthPx, outlined);
  return hslToCss(hsl);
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
  return measurePolylineLength(points);
}

function lerpPolyline(points: Point[], t: number, totalLength: number): Point {
  return pointAtDistance(points, Math.max(0, Math.min(1, t)) * totalLength);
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
    segmentationSeed: params.segmentation.seed,
    renderingSeed: params.rendering.seed,
    appearanceSeed: params.appearance.seed,
    canvasWidth: params.shape.canvasWidth,
    canvasHeight: params.shape.canvasHeight,
    borderWidth: params.shape.borderWidth,
    fieldLayers: params.shape.fieldLayers,
    symmetryMode: params.shape.symmetryMode,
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
    scalePreset: params.shape.scalePreset,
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
    const shapeRoot = createRandomRoot(ps.seed, { algorithm: 'fidenza.shape' });
    const segmentationRoot = createRandomRoot(ps.segmentationSeed, {
      algorithm: 'fidenza.segmentation',
    });
    const renderingRoot = createRandomRoot(ps.renderingSeed, { algorithm: 'fidenza.rendering' });
    const appearanceRoot = createRandomRoot(ps.appearanceSeed, { algorithm: 'fidenza.appearance' });
    const shapeWidthRng = shapeRoot.stream(FIDENZA_RANDOM_STREAMS.shapeWidth);
    const shapeSpawnRng = shapeRoot.stream(FIDENZA_RANDOM_STREAMS.shapeSpawn);
    const paletteRng = appearanceRoot.stream(FIDENZA_RANDOM_STREAMS.palette);
    const backgroundRng = appearanceRoot.stream(FIDENZA_RANDOM_STREAMS.background);
    const segmentationRng = segmentationRoot.stream(FIDENZA_RANDOM_STREAMS.segmentation);
    const renderSamplesRng = appearanceRoot.stream(FIDENZA_RANDOM_STREAMS.renderSamples);
    const textureRng = appearanceRoot.stream(FIDENZA_RANDOM_STREAMS.texture);
    let currentPalette: FidenzaPalette | null = null;
    let currentBgHsl: FidenzaHslColor | null = null;
    let computedField: ComputedField | null = null;
    const flowCellSize = 5;
    let curves: Curve[] = [];
    let spatialHash: SpatialHash<Segment> | null = null;

    // FieldEvalContext — wraps p5 noise/dist for the shared flowfield module
    const makeFieldCtx = (): FieldEvalContext => ({
      canvasW: ps.canvasWidth,
      canvasH: ps.canvasHeight,
      scalar: scalarFieldFromSampler(
        (x, y = 0, z = 0) => p.noise(x, y, z),
        { kind: 'noise', rangeKind: 'unit', label: 'fidenza.p5.noise' },
      ),
      dist: (x1, y1, x2, y2) => p.dist(x1, y1, x2, y2),
    });

    // --- Color helpers ---

    const nextFrom = (rng: RandomStream): (() => number) => () => rng.next();

    function getPalette(key: string): FidenzaPalette {
      if (key === 'luxeDerived') return buildLuxeDerivedPalette(nextFrom(paletteRng));
      return getFidenzaPalette(key);
    }

    function resolveBackground(palette: FidenzaPalette): string {
      const hsl = palette.pickBackground(ps.scalePreset ?? 'medium', nextFrom(backgroundRng));
      currentBgHsl = hsl;
      return hslToCss(hsl);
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
        rnd: nextFrom(segmentationRng),
      });
    }

    function captureRenderSamples(curve: Curve): void {
      curve.segmentColorSamples = curve.segmentRanges.map(() =>
        captureColorSamples(currentPalette!, nextFrom(renderSamplesRng)),
      );
    }

    function buildRenderChunks(curve: Curve): RenderChunk[] {
      const outlined = ps.renderMode === 'outline';
      return curve.segmentRanges.map((range, index) => ({
        ...range,
        color: resolveColorFromSamples(
          currentPalette!,
          curve.segmentColorSamples[index] ?? [],
          currentBgHsl,
          curve.width,
          outlined,
        ),
      }));
    }

    // --- Flow Field ---

    function computeFlowField(): void {
      const layeredFn = buildLayeredFn(ps.fieldLayers, makeFieldCtx());
      computedField = buildField(layeredFn, ps.canvasWidth, ps.canvasHeight, flowCellSize);
      if (ps.symmetryMode !== 'none') applySymmetry(computedField, ps.symmetryMode);
    }

    function getFlowAngle(x: number, y: number): number {
      if (!computedField) return 0;
      const { angle: sampledAngle, speed } = sampleField(computedField, x, y);
      const modifiers = { ...defaultIntegrationModifiers(), quantizeSteps: ps.angleDivisor };
      return applyIntegrationModifiers(sampledAngle, speed, ps.stepLength, modifiers, 0).angle;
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
      if (ps.texture === 'none') return;
      const source = readPixelBuffer();
      const runtime = materialRuntime(ps.texture);
      const transform = materialTransformForTexture(ps.texture);
      const output = transform
        ? applyMaterialTransform(source, transform, runtime)
        : applyMaterialPreset(source, materialPreset(materialPresetForTexture(ps.texture), 1), runtime);
      writePixelBuffer(output);
    }

    function brushSeed(label: string): number {
      return renderingRoot.seedFor(`${FIDENZA_RANDOM_STREAMS.brush}.${label}`);
    }

    function readPixelBuffer(): RgbaBuffer {
      p.loadPixels();
      const d = p.pixelDensity();
      return {
        width: p.width * d,
        height: p.height * d,
        data: new Uint8ClampedArray(p.pixels),
      };
    }

    function writePixelBuffer(buffer: RgbaBuffer): void {
      p.loadPixels();
      const total = Math.min(p.pixels.length, buffer.data.length);
      for (let i = 0; i < total; i++) p.pixels[i] = buffer.data[i] ?? 0;
      p.updatePixels();
    }

    function materialRuntime(label: string): MaterialRuntime {
      return { rng: textureRng.fork(label) };
    }

    function materialPresetForTexture(texture: TextureType): Parameters<typeof materialPreset>[0] {
      switch (texture) {
        case 'concrete': return 'concrete';
        case 'risograph': return 'risograph';
        case 'watercolor': return 'watercolorWash';
        case 'none':
        case 'paper':
        case 'canvas':
        case 'filmGrain':
        case 'halftone':
        case 'vignette':
        case 'worn':
        case 'mezzotint':
        case 'scanlines':
          return 'paperGrain';
      }
    }

    function materialTransformForTexture(texture: TextureType): MaterialTransformConfig | null {
      switch (texture) {
        case 'paper':
          return { kind: 'grain', options: { amount: 12, monochrome: true } };
        case 'canvas':
          return { kind: 'canvasWeave', options: { spacingX: 3, spacingY: 3, strength: 18, jitter: 0.4 } };
        case 'filmGrain':
          return { kind: 'filmGrain', options: { amount: 25, blockSize: 2, clusterAmount: 0.4 } };
        case 'halftone':
          return { kind: 'halftone', options: { cellSize: 4, blend: 0.35 } };
        case 'vignette':
          return { kind: 'vignette', options: { strength: 0.45, power: 2.2 } };
        case 'worn':
          return { kind: 'luminanceSpeckle', options: { amount: 60, darkProbability: 0.0003, lightProbability: 0.00095 } };
        case 'mezzotint':
          return { kind: 'mezzotint', options: { amount: 24, darkProbability: 0.15, lightProbability: 0.08 } };
        case 'scanlines':
          return { kind: 'scanlines', options: { spacing: 3, darken: 25, wobble: 8 } };
        case 'concrete':
        case 'risograph':
        case 'watercolor':
        case 'none':
          return null;
      }
    }

    // --- Spatial Hash ---

    function insertSpatialSegment(hash: SpatialHash<Segment>, segment: Segment): void {
      hash.insert(
        segment,
        aabbForSegment(segment.x1, segment.y1, segment.x2, segment.y2, segment.width / 2),
      );
    }

    function checkCollision(
      newSeg: Segment,
      hash: SpatialHash<Segment>,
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
      const nearby = hash.queryCandidates(midX, midY, queryRadius);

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

        const dist = segmentsProperlyIntersectXY(
          newSeg.x1,
          newSeg.y1,
          newSeg.x2,
          newSeg.y2,
          other.x1,
          other.y1,
          other.x2,
          other.y2,
        )
          ? 0
          : distSegmentToSegmentXY(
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

        if (spatialHash) insertSpatialSegment(spatialHash, newSeg);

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

        if (spatialHash) insertSpatialSegment(spatialHash, newSeg);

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
        const ribbon = buildRibbonGeometry(pts, {
          width: { type: 'constant', width: this.width },
          edgeDisplacement: {
            fn: ({ index }) => ps.boilAmount > 0
              ? (p.noise(index * 0.15, this.id * 7.3) - 0.5) * ps.boilAmount
              : 0,
          },
        });

        return {
          topEdge: ribbon.leftEdge.map(({ x, y }) => ({ x, y })),
          bottomEdge: ribbon.rightEdge.map(({ x, y }) => ({ x, y })),
        };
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
          const strokeSeed = brushSeed(`${this.id}.${chunk.startIdx}.${chunk.endIdx}`);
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
      const t = skewedRandomWith(nextFrom(shapeWidthRng), ps.widthSkew);
      return ps.minWidth + t * (ps.maxWidth - ps.minWidth);
    }

    function fieldHasNoSingularities(): boolean {
      return ps.fieldLayers.every(
        (l: FieldLayer) => FIELD_TYPE_FLAGS[l.type as FieldType]?.noSingularities === true,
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
      spatialHash = new SpatialHash<Segment>(
        150,
        Math.max(ps.canvasWidth, ps.canvasHeight),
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

        const x = shapeSpawnRng.float(bounds.minX, bounds.maxX);
        const y = shapeSpawnRng.float(bounds.minY, bounds.maxY);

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
        const strokeSeed = brushSeed(`${curve.id}.${chunk.startIdx}.${chunk.endIdx}`);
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
      p.noiseSeed(shapeRoot.seedFor(FIDENZA_RANDOM_STREAMS.fieldNoise));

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
