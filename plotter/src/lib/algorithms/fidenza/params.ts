import LZString from 'lz-string';
import type { FieldType, FieldLayer, FieldLayerMeta, NumericMeta } from '$lib/flowfield/layers.ts';
import { FIELD_TYPES, FIELD_TYPE_SCHEMA, createDefaultLayer } from '$lib/flowfield/layers.ts';
import type { SymmetryMode } from '$lib/flowfield/symmetry.ts';
import { decodeSeed, normalizeTraits, traitsToParams } from './explore-spec.ts';

// Re-export so all existing consumers (tests, engine, ExpertPanel) continue to work
export type { FieldType, FieldLayer, FieldLayerMeta, NumericMeta };
export { FIELD_TYPES, FIELD_TYPE_SCHEMA, createDefaultLayer };
export type { SymmetryMode };

// ─── Fidenza-specific types ───────────────────────────────────────────────────

export type FidenzaRenderMode = 'solid' | 'brush' | 'strands' | 'outline' | 'dots' | 'flowField';

export type FidenzaScalePreset =
  | 'microUniform'
  | 'small'
  | 'medium'
  | 'large'
  | 'jumbo'
  | 'jumboXL'
  | 'uniform';

export type FidenzaTurbulence = 'none' | 'low' | 'med' | 'high';
export type FidenzaShapeAngles = 'curved' | 'sharp';
export type FidenzaCollisionMode = 'noOverlap' | 'relaxed' | 'anywhereGoes';

export type TextureType =
  | 'none'
  | 'paper'
  | 'canvas'
  | 'filmGrain'
  | 'halftone'
  | 'vignette'
  | 'worn'
  | 'concrete'
  | 'risograph'
  | 'watercolor'
  | 'mezzotint'
  | 'scanlines';

export interface FidenzaShapeState {
  seed: number;
  fieldLayers: FieldLayer[];
  symmetryMode: SymmetryMode;

  scalePreset: FidenzaScalePreset;
  widthBucketValue: number;
  turbulence: FidenzaTurbulence;
  shapeAngles: FidenzaShapeAngles;

  spiral: boolean;
  margin: boolean;
  collisionMode: FidenzaCollisionMode;

  canvasWidth: number;
  canvasHeight: number;
  borderWidth: number;
  stepLength: number;
  maxSteps: number;
  minCurveLength: number;
  maxSpawnAttempts: number;
  maxGenerationTime: number;
  spawnMode: 'grid' | 'poisson' | 'phyllotaxis' | 'random';
  /** Grid cell size for spawn candidates, as a fraction of canvas width. Default 0.015. */
  spawnGridSpacing: number;
  /** Gaussian jitter sigma for spawn grid, as a fraction of canvas width. Default 0.03. */
  spawnJitterSigma: number;
  minWidth: number;
  maxWidth: number;
  widthSkew: number;
  collisionMargin: number;
  marginInset: number;
  edgeBleed: number;
  uniformWidth: boolean;
  uniformWidthValue: number;
  growthMode: 'bidirectional' | 'forward';
}

export interface FidenzaSegmentationState {
  seed: number;

  segmentMode: 'standard' | 'overlays' | 'chunkedBlocks' | 'square' | 'singleBody';

  segmentCountPerSide: number;
  segmentSpan: number;
  segmentSpanVariance: number;
  centerBodyBias: number;
  segmentSymmetry: number;
  chunkMinScale: number;
  chunkMaxScale: number;
  chunkSkew: number;
  sortByWidth: boolean;
}

export interface FidenzaRenderingState {
  seed: number;

  renderMode: FidenzaRenderMode;

  brushDensity: number;
  brushNoise: number;
  brushOpacity: number;
  brushSpanJitter: number;
  brushBoil: number;

  edgeStrokeWeight: number;
  edgeStrokeOpacity: number;
  boilAmount: number;

  angleDivisor: number;
}

export interface FidenzaAppearanceState {
  seed: number;

  paletteKey: string;
  texture: TextureType;
}

// ─── FidenzaParams ────────────────────────────────────────────────────────────

export interface FidenzaParams {
  shape: FidenzaShapeState;
  segmentation: FidenzaSegmentationState;
  rendering: FidenzaRenderingState;
  appearance: FidenzaAppearanceState;
  exploreSeed: number | null;
  toJSON(): SerializedFidenzaParams;
}

export type SerializedFidenzaParams = Pick<
  FidenzaParams,
  'shape' | 'segmentation' | 'rendering' | 'appearance' | 'exploreSeed'
>;

// ─── Schema types ─────────────────────────────────────────────────────────────

type NumericFidenzaKeys =
  | 'seed'
  | 'canvasWidth'
  | 'canvasHeight'
  | 'borderWidth'
  | 'stepLength'
  | 'maxSteps'
  | 'minCurveLength'
  | 'maxSpawnAttempts'
  | 'spawnGridSpacing'
  | 'spawnJitterSigma'
  | 'minWidth'
  | 'maxWidth'
  | 'widthSkew'
  | 'collisionMargin'
  | 'edgeStrokeWeight'
  | 'edgeStrokeOpacity'
  | 'boilAmount'
  | 'marginInset'
  | 'edgeBleed'
  | 'brushDensity'
  | 'brushNoise'
  | 'brushOpacity'
  | 'angleDivisor'
  | 'uniformWidthValue';

type SemanticNumericFidenzaKeys =
  | 'segmentCountPerSide'
  | 'segmentSpan'
  | 'segmentSpanVariance'
  | 'centerBodyBias'
  | 'segmentSymmetry'
  | 'chunkMinScale'
  | 'chunkMaxScale'
  | 'chunkSkew'
  | 'brushSpanJitter'
  | 'brushBoil';

type FidenzaParamMeta = Partial<
  Record<NumericFidenzaKeys | SemanticNumericFidenzaKeys, NumericMeta>
>;

// ─── FIDENZA_PARAM_SCHEMA ─────────────────────────────────────────────────────

export const FIDENZA_PARAM_SCHEMA = {
  seed: { min: 0, max: 1073741823, step: 1, label: 'Seed' },
  canvasWidth: { min: 500, max: 3000, step: 100, label: 'Canvas width' },
  canvasHeight: { min: 500, max: 3000, step: 100, label: 'Canvas height' },
  borderWidth: { min: 0, max: 150, step: 5, label: 'Border width' },
  stepLength: { min: 1, max: 20, step: 1, label: 'Step length' },
  maxSteps: { min: 50, max: 2000, step: 50, label: 'Max steps' },
  minCurveLength: { min: 3, max: 50, step: 1, label: 'Min curve length' },
  maxSpawnAttempts: { min: 500, max: 25000, step: 500, label: 'Spawn attempts' },
  spawnGridSpacing: { min: 0.005, max: 0.05, step: 0.005, label: 'Spawn grid spacing' },
  spawnJitterSigma: { min: 0, max: 0.1, step: 0.005, label: 'Spawn jitter sigma' },
  minWidth: { min: 2, max: 50, step: 1, label: 'Min width' },
  maxWidth: { min: 10, max: 400, step: 5, label: 'Max width' },
  widthSkew: { min: -1, max: 1, step: 0.1, label: 'Width skew' },
  collisionMargin: { min: 0, max: 15, step: 0.5, label: 'Collision margin' },
  edgeStrokeWeight: { min: 0, max: 10, step: 0.5, label: 'Edge stroke weight' },
  edgeStrokeOpacity: { min: 0, max: 100, step: 5, label: 'Edge stroke opacity' },
  boilAmount: { min: 0, max: 30, step: 1, label: 'Boil amount' },
  marginInset: { min: 0, max: 150, step: 5, label: 'Margin inset' },
  edgeBleed: { min: 0, max: 200, step: 5, label: 'Edge bleed' },
  brushDensity: { min: 0.1, max: 3, step: 0.1, label: 'Brush density' },
  brushNoise: { min: 0, max: 15, step: 0.5, label: 'Brush noise' },
  brushOpacity: { min: 10, max: 100, step: 5, label: 'Brush opacity' },
  angleDivisor: { min: 0, max: 10, step: 1, label: 'Angle divisor' },
  uniformWidthValue: { min: 1, max: 400, step: 1, label: 'Uniform width value' },
  segmentCountPerSide: { min: 0, max: 6, step: 1, label: 'Segments per side' },
  segmentSpan: { min: 0.03, max: 0.45, step: 0.01, label: 'Segment span' },
  segmentSpanVariance: { min: 0, max: 0.25, step: 0.01, label: 'Segment variance' },
  centerBodyBias: { min: 0, max: 1, step: 0.05, label: 'Center body bias' },
  segmentSymmetry: { min: 0, max: 1, step: 0.05, label: 'Symmetry' },
  chunkMinScale: { min: 0.5, max: 8, step: 0.25, label: 'Chunk min length' },
  chunkMaxScale: { min: 0.5, max: 12, step: 0.25, label: 'Chunk max length' },
  chunkSkew: { min: -1, max: 1, step: 0.1, label: 'Chunk skew' },
  brushSpanJitter: { min: 0, max: 0.5, step: 0.01, label: 'Brush span jitter' },
  brushBoil: { min: 0, max: 1, step: 0.05, label: 'Brush boil' },
} satisfies FidenzaParamMeta;

// ─── Defaults ─────────────────────────────────────────────────────────────────

export function createDefaultFidenzaLayer(type: FieldType = 'perlin'): FieldLayer {
  const layer = createDefaultLayer(type);

  switch (type) {
    case 'perlin':
      return {
        ...layer,
        noiseScale: 0.0006,
        angleMultiplier: 2,
      };
    case 'spiral':
      return {
        ...layer,
        spiralRamp: Math.PI / (1.5 * 1500),
        centerX: 0.5,
        centerY: 0.4,
      };
    default:
      return layer;
  }
}

export function createDefaultFidenzaDomains(seed = 1): SerializedFidenzaParams {
  return {
    shape: {
      seed,
      fieldLayers: [createDefaultFidenzaLayer('perlin')],
      symmetryMode: 'none',
      scalePreset: 'medium',
      widthBucketValue: 30,
      turbulence: 'med',
      shapeAngles: 'curved',
      spiral: false,
      margin: false,
      collisionMode: 'noOverlap',
      canvasWidth: 1500,
      canvasHeight: 1800,
      borderWidth: 0,
      stepLength: 5,
      maxSteps: 500,
      minCurveLength: 10,
      maxSpawnAttempts: 4000,
      maxGenerationTime: 60000,
      spawnMode: 'grid',
      spawnGridSpacing: 0.015,
      spawnJitterSigma: 0.03,
      minWidth: 5,
      maxWidth: 55,
      widthSkew: -0.2,
      collisionMargin: 2,
      marginInset: 0,
      edgeBleed: 0,
      uniformWidth: false,
      uniformWidthValue: 30,
      growthMode: 'bidirectional',
    },
    segmentation: {
      seed,
      segmentMode: 'standard',
      segmentCountPerSide: 0,
      segmentSpan: 0.18,
      segmentSpanVariance: 0.05,
      centerBodyBias: 0.72,
      segmentSymmetry: 0.55,
      chunkMinScale: 1,
      chunkMaxScale: 5,
      chunkSkew: 0,
      sortByWidth: true,
    },
    rendering: {
      seed,
      renderMode: 'solid',
      brushDensity: 2.5,
      brushNoise: 5,
      brushOpacity: 70,
      brushSpanJitter: 0.15,
      brushBoil: 0.35,
      edgeStrokeWeight: 0,
      edgeStrokeOpacity: 30,
      boilAmount: 0,
      angleDivisor: 0,
    },
    appearance: {
      seed,
      paletteKey: 'luxe',
      texture: 'none',
    },
    exploreSeed: null,
  };
}

function serializableParams(params: SerializedFidenzaParams): SerializedFidenzaParams {
  return {
    shape: {
      ...params.shape,
      fieldLayers: params.shape.fieldLayers.map((layer) => ({ ...layer })),
    },
    segmentation: { ...params.segmentation },
    rendering: { ...params.rendering },
    appearance: { ...params.appearance },
    exploreSeed: params.exploreSeed,
  };
}

interface CompactParamsPayload {
  s: FidenzaShapeState;
  g: FidenzaSegmentationState;
  r: FidenzaRenderingState;
  a: FidenzaAppearanceState;
  e: number | null;
}

type CompactParamsPatch = Partial<{
  s: Partial<FidenzaShapeState>;
  g: Partial<FidenzaSegmentationState>;
  r: Partial<FidenzaRenderingState>;
  a: Partial<FidenzaAppearanceState>;
  e: number | null;
}>;

interface FullSerializedPayload {
  v: 1;
  m: 'f';
  p: CompactParamsPayload;
}

interface DeltaSerializedPayload {
  v: 1;
  m: 'd';
  e: number;
  p: CompactParamsPatch;
}

type SerializedPayload = FullSerializedPayload | DeltaSerializedPayload;

function compactParams(params: SerializedFidenzaParams): CompactParamsPayload {
  return {
    s: { ...params.shape, fieldLayers: params.shape.fieldLayers.map((layer) => ({ ...layer })) },
    g: { ...params.segmentation },
    r: { ...params.rendering },
    a: { ...params.appearance },
    e: params.exploreSeed,
  };
}

function expandParams(payload: CompactParamsPayload): SerializedFidenzaParams {
  return serializableParams({
    shape: payload.s,
    segmentation: payload.g,
    rendering: payload.r,
    appearance: payload.a,
    exploreSeed: payload.e,
  });
}

function cloneValue<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => cloneValue(item)) as T;
  }
  if (value && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>).map(([key, item]) => [
      key,
      cloneValue(item),
    ]);
    return Object.fromEntries(entries) as T;
  }
  return value;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function deepEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((item, index) => deepEqual(item, b[index]));
  }
  if (isPlainObject(a) && isPlainObject(b)) {
    const aKeys = Object.keys(a);
    const bKeys = Object.keys(b);
    return aKeys.length === bKeys.length && aKeys.every((key) => deepEqual(a[key], b[key]));
  }
  return false;
}

function buildDiff<T>(current: T, baseline: T): T | undefined {
  if (deepEqual(current, baseline)) return undefined;
  if (Array.isArray(current) || !isPlainObject(current) || !isPlainObject(baseline)) {
    return cloneValue(current);
  }

  const diffEntries = Object.entries(current)
    .map(([key, value]) => [key, buildDiff(value, baseline[key])] as const)
    .filter(([, value]) => value !== undefined);

  if (diffEntries.length === 0) return undefined;
  return Object.fromEntries(diffEntries) as T;
}

function applyDiff<T>(baseline: T, patch: unknown): T {
  if (patch === undefined) return cloneValue(baseline);
  if (Array.isArray(patch) || !isPlainObject(patch) || !isPlainObject(baseline)) {
    return cloneValue(patch as T);
  }

  const merged: Record<string, unknown> = {
    ...cloneValue(baseline as Record<string, unknown>),
  };
  for (const [key, value] of Object.entries(patch)) {
    merged[key] = applyDiff((baseline as Record<string, unknown>)[key], value);
  }
  return merged as T;
}

function createBaselineFromExploreSeed(exploreSeed: number): SerializedFidenzaParams | null {
  const traits = normalizeTraits(decodeSeed(exploreSeed));
  const params = traitsToParams(traits);
  if (!params.shape || !params.segmentation || !params.rendering || !params.appearance) return null;
  return serializableParams({
    shape: params.shape,
    segmentation: params.segmentation,
    rendering: params.rendering,
    appearance: params.appearance,
    exploreSeed,
  });
}

function createFullPayload(params: SerializedFidenzaParams): FullSerializedPayload {
  return {
    v: 1,
    m: 'f',
    p: compactParams(params),
  };
}

function createDeltaPayload(params: SerializedFidenzaParams): DeltaSerializedPayload | null {
  if (params.exploreSeed == null) return null;
  const baseline = createBaselineFromExploreSeed(params.exploreSeed);
  if (!baseline) return null;

  const patch: CompactParamsPatch = {};
  const current = compactParams(params);
  const baselineCompact = compactParams(baseline);

  const shapeDiff = buildDiff(current.s, baselineCompact.s);
  if (shapeDiff) patch.s = shapeDiff;
  const segmentationDiff = buildDiff(current.g, baselineCompact.g);
  if (segmentationDiff) patch.g = segmentationDiff;
  const renderingDiff = buildDiff(current.r, baselineCompact.r);
  if (renderingDiff) patch.r = renderingDiff;
  const appearanceDiff = buildDiff(current.a, baselineCompact.a);
  if (appearanceDiff) patch.a = appearanceDiff;
  if (current.e !== baselineCompact.e) patch.e = current.e;

  return {
    v: 1,
    m: 'd',
    e: params.exploreSeed,
    p: patch,
  };
}

function compressPayload(payload: SerializedPayload): string {
  return LZString.compressToEncodedURIComponent(JSON.stringify(payload));
}

function isCompactParamsPayload(value: unknown): value is CompactParamsPayload {
  if (!isPlainObject(value)) return false;
  return (
    isPlainObject(value['s']) &&
    isPlainObject(value['g']) &&
    isPlainObject(value['r']) &&
    isPlainObject(value['a']) &&
    'e' in value
  );
}

function isCompactParamsPatch(value: unknown): value is CompactParamsPatch {
  if (!isPlainObject(value)) return false;
  const obj = value as Record<string, unknown>;
  return (
    (obj['s'] === undefined || isPlainObject(obj['s'])) &&
    (obj['g'] === undefined || isPlainObject(obj['g'])) &&
    (obj['r'] === undefined || isPlainObject(obj['r'])) &&
    (obj['a'] === undefined || isPlainObject(obj['a'])) &&
    (obj['e'] === undefined || typeof obj['e'] === 'number' || obj['e'] === null)
  );
}

function makeFidenzaParams(params: SerializedFidenzaParams): FidenzaParams {
  const target = {
    shape: params.shape,
    segmentation: params.segmentation,
    rendering: params.rendering,
    appearance: params.appearance,
    exploreSeed: params.exploreSeed,
  } as FidenzaParams;
  Object.defineProperty(target, 'toJSON', {
    enumerable: false,
    configurable: true,
    value(this: FidenzaParams): SerializedFidenzaParams {
      return serializableParams({
        shape: this.shape,
        segmentation: this.segmentation,
        rendering: this.rendering,
        appearance: this.appearance,
        exploreSeed: this.exploreSeed,
      });
    },
  });
  return target;
}

export function createFidenzaParams(): FidenzaParams {
  return makeFidenzaParams(createDefaultFidenzaDomains());
}

export function setAllFidenzaSeeds(params: FidenzaParams, seed: number): void {
  params.shape.seed = seed;
  params.segmentation.seed = seed;
  params.rendering.seed = seed;
  params.appearance.seed = seed;
}

export function isNestedSerializedFidenzaParams(value: unknown): value is SerializedFidenzaParams {
  if (typeof value !== 'object' || value === null) return false;
  const obj = value as Record<string, unknown>;
  return (
    typeof obj['shape'] === 'object' &&
    obj['shape'] !== null &&
    typeof obj['segmentation'] === 'object' &&
    obj['segmentation'] !== null &&
    typeof obj['rendering'] === 'object' &&
    obj['rendering'] !== null &&
    typeof obj['appearance'] === 'object' &&
    obj['appearance'] !== null
  );
}

export function serializeFidenzaParams(params: FidenzaParams): string {
  const current = serializableParams({
    shape: params.shape,
    segmentation: params.segmentation,
    rendering: params.rendering,
    appearance: params.appearance,
    exploreSeed: params.exploreSeed,
  });

  const fullPayload = createFullPayload(current);
  const fullEncoded = compressPayload(fullPayload);

  const deltaPayload = createDeltaPayload(current);
  if (!deltaPayload) return fullEncoded;

  const deltaEncoded = compressPayload(deltaPayload);
  return deltaEncoded.length < fullEncoded.length ? deltaEncoded : fullEncoded;
}

export function deserializeFidenzaParams(raw: string): FidenzaParams {
  if (!raw) return createFidenzaParams();
  try {
    const decompressed = LZString.decompressFromEncodedURIComponent(raw);
    if (!decompressed) return createFidenzaParams();
    const parsed: unknown = JSON.parse(decompressed);
    if (!isValidPayload(parsed)) return createFidenzaParams();
    if (parsed.m === 'f') {
      return makeFidenzaParams(expandParams(parsed.p));
    }

    const baseline = createBaselineFromExploreSeed(parsed.e);
    if (!baseline) return createFidenzaParams();
    const compactBaseline = compactParams(baseline);
    const merged: CompactParamsPayload = {
      s: applyDiff(compactBaseline.s, parsed.p.s),
      g: applyDiff(compactBaseline.g, parsed.p.g),
      r: applyDiff(compactBaseline.r, parsed.p.r),
      a: applyDiff(compactBaseline.a, parsed.p.a),
      e: parsed.p.e === undefined ? compactBaseline.e : parsed.p.e,
    };
    return makeFidenzaParams(expandParams(merged));
  } catch {
    return createFidenzaParams();
  }
}

function isValidPayload(value: unknown): value is SerializedPayload {
  if (typeof value !== 'object' || value === null) return false;
  const obj = value as Record<string, unknown>;
  if (obj['v'] !== 1) return false;
  if (obj['m'] === 'f') {
    return isCompactParamsPayload(obj['p']);
  }
  if (obj['m'] === 'd') {
    return typeof obj['e'] === 'number' && isCompactParamsPatch(obj['p']);
  }
  return false;
}
