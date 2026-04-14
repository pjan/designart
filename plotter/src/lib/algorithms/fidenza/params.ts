import LZString from 'lz-string';
import type { FieldType, FieldLayer, FieldLayerMeta, NumericMeta } from '$lib/flowfield/layers.ts';
import { FIELD_TYPES, FIELD_TYPE_SCHEMA, createDefaultLayer } from '$lib/flowfield/layers.ts';

// Re-export so all existing consumers (tests, engine, Panel) continue to work
export type { FieldType, FieldLayer, FieldLayerMeta, NumericMeta };
export { FIELD_TYPES, FIELD_TYPE_SCHEMA, createDefaultLayer };

// ─── Fidenza-specific types ───────────────────────────────────────────────────

// Legacy render modes used by the current engine/UI. Kept in Phase 1 as
// compatibility fields projected from the nested domain model.
export type RenderMode = 'superBlocks' | 'outline' | 'softShapes' | 'dots' | 'flowField';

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
  | 'none' | 'paper' | 'canvas' | 'filmGrain' | 'halftone'
  | 'vignette' | 'worn' | 'concrete' | 'risograph' | 'watercolor'
  | 'mezzotint' | 'scanlines';

export interface FidenzaShapeState {
  seed: number;
  fieldLayers: FieldLayer[];

  scalePreset: FidenzaScalePreset;
  scaleUnlocked: boolean;

  widthBucketValue: number;
  averageLength: number;
  laneSpacing: number;

  turbulence: FidenzaTurbulence;
  baseAngle: number;
  shapeAngles: FidenzaShapeAngles;

  spiral: boolean;
  margin: boolean;
  collisionMode: FidenzaCollisionMode;

  // Legacy flat engine fields kept as the canonical home in Phase 1.
  canvasWidth: number;
  canvasHeight: number;
  borderWidth: number;
  stepLength: number;
  maxSteps: number;
  minCurveLength: number;
  maxSpawnAttempts: number;
  maxGenerationTime: number;
  minWidth: number;
  maxWidth: number;
  widthSkew: number;
  collisionMargin: number;
  marginInset: number;
  uniformWidth: boolean;
  uniformWidthValue: number;
}

export interface FidenzaSegmentationState {
  seed: number;

  segmentMode: 'standard' | 'superBlocks' | 'square' | 'singleBody';

  segmentCountPerSide: number;
  segmentSpan: number;
  segmentSpanVariance: number;
  centerBodyBias: number;
  segmentSymmetry: number;

  // Legacy flat engine fields kept as the canonical home in Phase 1.
  chunkSkew: number;
  chunkMinLen: number;
  chunkMaxLen: number;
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

  // Legacy flat engine fields kept as the canonical home in Phase 1.
  angleDivisor: number;
}

export interface FidenzaAppearanceState {
  seed: number;

  paletteKey: string;
  texture: TextureType;
  backgroundOverride: string | null;
}

export interface LegacyCompatibleFidenzaParams {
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
  chunkSkew: number;
  collisionMargin: number;
  renderMode: RenderMode;
  edgeStrokeWeight: number;
  edgeStrokeOpacity: number;
  boilAmount: number;
  texture: TextureType;
  sortByWidth: boolean;
  softStrokeDensity: number;
  softStrokeNoise: number;
  softStrokeOpacity: number;
  marginInset: number;
  paletteKey: string;
  chunkMinLen: number;
  chunkMaxLen: number;
  angleDivisor: number;
  uniformWidth: boolean;
  uniformWidthValue: number;
  squareChunks: boolean;
  collisionMode: FidenzaCollisionMode;
}

// ─── FidenzaParams ────────────────────────────────────────────────────────────

export interface FidenzaParams extends Record<string, unknown>, LegacyCompatibleFidenzaParams {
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

type NumericFidenzaKeys = {
  [K in keyof LegacyCompatibleFidenzaParams]: LegacyCompatibleFidenzaParams[K] extends number ? K : never;
}[keyof LegacyCompatibleFidenzaParams];

type SemanticNumericFidenzaKeys =
  | 'segmentCountPerSide'
  | 'segmentSpan'
  | 'segmentSpanVariance'
  | 'centerBodyBias'
  | 'segmentSymmetry'
  | 'brushSpanJitter'
  | 'brushBoil';

type FidenzaParamMeta = Partial<Record<NumericFidenzaKeys | SemanticNumericFidenzaKeys, NumericMeta>>;

// ─── FIDENZA_PARAM_SCHEMA ─────────────────────────────────────────────────────

export const FIDENZA_PARAM_SCHEMA = {
  seed:              { min: 0,    max: 1073741823, step: 1,   label: 'Seed' },
  canvasWidth:       { min: 500,  max: 3000,   step: 100,    label: 'Canvas width' },
  canvasHeight:      { min: 500,  max: 3000,   step: 100,    label: 'Canvas height' },
  borderWidth:       { min: 0,    max: 150,    step: 5,      label: 'Border width' },
  stepLength:        { min: 1,    max: 20,     step: 1,      label: 'Step length' },
  maxSteps:          { min: 50,   max: 2000,   step: 50,     label: 'Max steps' },
  minCurveLength:    { min: 3,    max: 50,     step: 1,      label: 'Min curve length' },
  maxSpawnAttempts:  { min: 500,  max: 25000,  step: 500,    label: 'Spawn attempts' },
  minWidth:          { min: 2,    max: 50,     step: 1,      label: 'Min width' },
  maxWidth:          { min: 10,   max: 400,    step: 5,      label: 'Max width' },
  widthSkew:         { min: -1,   max: 1,      step: 0.1,    label: 'Width skew' },
  chunkSkew:         { min: -1,   max: 1,      step: 0.1,    label: 'Chunk skew' },
  collisionMargin:   { min: 0,    max: 15,     step: 0.5,    label: 'Collision margin' },
  edgeStrokeWeight:  { min: 0,    max: 10,     step: 0.5,    label: 'Edge stroke weight' },
  edgeStrokeOpacity: { min: 0,    max: 100,    step: 5,      label: 'Edge stroke opacity' },
  boilAmount:        { min: 0,    max: 30,     step: 1,      label: 'Boil amount' },
  marginInset:       { min: 0,    max: 150,    step: 5,      label: 'Margin inset' },
  chunkMinLen:       { min: 3,    max: 30,     step: 1,      label: 'Chunk min length' },
  chunkMaxLen:       { min: 5,    max: 100,    step: 1,      label: 'Chunk max length' },
  softStrokeDensity: { min: 0.1,  max: 3,      step: 0.1,    label: 'Stroke density' },
  softStrokeNoise:   { min: 0,    max: 15,     step: 0.5,    label: 'Stroke noise' },
  softStrokeOpacity: { min: 10,   max: 100,    step: 5,      label: 'Stroke opacity' },
  angleDivisor:      { min: 0,    max: 10,     step: 1,      label: 'Angle divisor' },
  uniformWidthValue: { min: 1,    max: 400,    step: 1,      label: 'Uniform width value' },
  segmentCountPerSide: { min: 0,  max: 6,      step: 1,      label: 'Segments per side' },
  segmentSpan:         { min: 0.03, max: 0.45, step: 0.01,   label: 'Segment span' },
  segmentSpanVariance: { min: 0,  max: 0.25,   step: 0.01,   label: 'Segment variance' },
  centerBodyBias:      { min: 0,  max: 1,      step: 0.05,   label: 'Center body bias' },
  segmentSymmetry:     { min: 0,  max: 1,      step: 0.05,   label: 'Symmetry' },
  brushSpanJitter:     { min: 0,  max: 0.5,    step: 0.01,   label: 'Brush span jitter' },
  brushBoil:           { min: 0,  max: 1,      step: 0.05,   label: 'Brush boil' },
} satisfies FidenzaParamMeta;

// ─── Defaults ─────────────────────────────────────────────────────────────────

export function createDefaultFidenzaDomains(
  seed = Math.floor(Math.random() * 999999),
): SerializedFidenzaParams {
  return {
    shape: {
      seed,
      fieldLayers: [createDefaultLayer('perlin')],
      scalePreset: 'medium',
      scaleUnlocked: false,
      widthBucketValue: 40,
      averageLength: 500,
      laneSpacing: 30,
      turbulence: 'med',
      baseAngle: 0,
      shapeAngles: 'curved',
      spiral: false,
      margin: false,
      collisionMode: 'noOverlap',
      canvasWidth: 1500,
      canvasHeight: 1500,
      borderWidth: 0,
      stepLength: 5,
      maxSteps: 500,
      minCurveLength: 10,
      maxSpawnAttempts: 5000,
      maxGenerationTime: 60000,
      minWidth: 5,
      maxWidth: 100,
      widthSkew: -0.5,
      collisionMargin: 2,
      marginInset: 0,
      uniformWidth: false,
      uniformWidthValue: 30,
    },
    segmentation: {
      seed,
      segmentMode: 'standard',
      segmentCountPerSide: 3,
      segmentSpan: 0.12,
      segmentSpanVariance: 0.04,
      centerBodyBias: 0.7,
      segmentSymmetry: 0.85,
      chunkSkew: 0,
      chunkMinLen: 8,
      chunkMaxLen: 40,
      sortByWidth: true,
    },
    rendering: {
      seed,
      renderMode: 'solid',
      brushDensity: 0.8,
      brushNoise: 3,
      brushOpacity: 50,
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
      texture: 'paper',
      backgroundOverride: null,
    },
    exploreSeed: null,
  };
}

function fromLegacyRenderMode(renderMode: RenderMode | undefined): FidenzaRenderMode {
  if (renderMode === 'softShapes') return 'strands';
  if (renderMode === 'outline') return 'outline';
  if (renderMode === 'dots') return 'dots';
  if (renderMode === 'flowField') return 'flowField';
  return 'solid';
}

function toLegacyRenderMode(renderMode: FidenzaRenderMode): RenderMode {
  if (renderMode === 'brush' || renderMode === 'strands') return 'softShapes';
  if (renderMode === 'outline') return 'outline';
  if (renderMode === 'dots') return 'dots';
  if (renderMode === 'flowField') return 'flowField';
  return 'superBlocks';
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

export function projectLegacyFidenzaParams(
  params: Readonly<SerializedFidenzaParams>,
): LegacyCompatibleFidenzaParams {
  return {
    seed: params.shape.seed,
    canvasWidth: params.shape.canvasWidth,
    canvasHeight: params.shape.canvasHeight,
    borderWidth: params.shape.borderWidth,
    fieldLayers: params.shape.fieldLayers.map((layer) => ({ ...layer })),
    stepLength: params.shape.stepLength,
    maxSteps: params.shape.maxSteps,
    minCurveLength: params.shape.minCurveLength,
    maxSpawnAttempts: params.shape.maxSpawnAttempts,
    maxGenerationTime: params.shape.maxGenerationTime,
    minWidth: params.shape.minWidth,
    maxWidth: params.shape.maxWidth,
    widthSkew: params.shape.widthSkew,
    chunkSkew: params.segmentation.chunkSkew,
    collisionMargin: params.shape.collisionMargin,
    renderMode: toLegacyRenderMode(params.rendering.renderMode),
    edgeStrokeWeight: params.rendering.edgeStrokeWeight,
    edgeStrokeOpacity: params.rendering.edgeStrokeOpacity,
    boilAmount: params.rendering.boilAmount,
    texture: params.appearance.texture,
    sortByWidth: params.segmentation.sortByWidth,
    softStrokeDensity: params.rendering.brushDensity,
    softStrokeNoise: params.rendering.brushNoise,
    softStrokeOpacity: params.rendering.brushOpacity,
    marginInset: params.shape.marginInset,
    paletteKey: params.appearance.paletteKey,
    chunkMinLen: params.segmentation.chunkMinLen,
    chunkMaxLen: params.segmentation.chunkMaxLen,
    angleDivisor: params.rendering.angleDivisor,
    uniformWidth: params.shape.uniformWidth,
    uniformWidthValue: params.shape.uniformWidthValue,
    squareChunks: params.segmentation.segmentMode === 'superBlocks',
    collisionMode: params.shape.collisionMode,
  };
}

function defineLegacyAccessor<K extends keyof LegacyCompatibleFidenzaParams>(
  target: FidenzaParams,
  key: K,
  get: () => LegacyCompatibleFidenzaParams[K],
  set: (value: LegacyCompatibleFidenzaParams[K]) => void,
): void {
  Object.defineProperty(target, key, {
    enumerable: true,
    configurable: true,
    get,
    set,
  });
}

function attachLegacyCompatibility(target: FidenzaParams): FidenzaParams {
  defineLegacyAccessor(target, 'seed', () => target.shape.seed, (value) => {
    target.shape.seed = value;
    target.segmentation.seed = value;
    target.rendering.seed = value;
    target.appearance.seed = value;
  });
  defineLegacyAccessor(target, 'canvasWidth', () => target.shape.canvasWidth, (value) => {
    target.shape.canvasWidth = value;
  });
  defineLegacyAccessor(target, 'canvasHeight', () => target.shape.canvasHeight, (value) => {
    target.shape.canvasHeight = value;
  });
  defineLegacyAccessor(target, 'borderWidth', () => target.shape.borderWidth, (value) => {
    target.shape.borderWidth = value;
    target.shape.margin = value > 0 || target.shape.marginInset > 0;
  });
  defineLegacyAccessor(target, 'fieldLayers', () => target.shape.fieldLayers, (value) => {
    target.shape.fieldLayers = value;
  });
  defineLegacyAccessor(target, 'stepLength', () => target.shape.stepLength, (value) => {
    target.shape.stepLength = value;
  });
  defineLegacyAccessor(target, 'maxSteps', () => target.shape.maxSteps, (value) => {
    target.shape.maxSteps = value;
    target.shape.averageLength = value;
  });
  defineLegacyAccessor(target, 'minCurveLength', () => target.shape.minCurveLength, (value) => {
    target.shape.minCurveLength = value;
  });
  defineLegacyAccessor(target, 'maxSpawnAttempts', () => target.shape.maxSpawnAttempts, (value) => {
    target.shape.maxSpawnAttempts = value;
  });
  defineLegacyAccessor(target, 'maxGenerationTime', () => target.shape.maxGenerationTime, (value) => {
    target.shape.maxGenerationTime = value;
  });
  defineLegacyAccessor(target, 'minWidth', () => target.shape.minWidth, (value) => {
    target.shape.minWidth = value;
  });
  defineLegacyAccessor(target, 'maxWidth', () => target.shape.maxWidth, (value) => {
    target.shape.maxWidth = value;
  });
  defineLegacyAccessor(target, 'widthSkew', () => target.shape.widthSkew, (value) => {
    target.shape.widthSkew = value;
  });
  defineLegacyAccessor(target, 'chunkSkew', () => target.segmentation.chunkSkew, (value) => {
    target.segmentation.chunkSkew = value;
  });
  defineLegacyAccessor(target, 'collisionMargin', () => target.shape.collisionMargin, (value) => {
    target.shape.collisionMargin = value;
  });
  defineLegacyAccessor(target, 'renderMode', () => toLegacyRenderMode(target.rendering.renderMode), (value) => {
    target.rendering.renderMode = fromLegacyRenderMode(value);
  });
  defineLegacyAccessor(target, 'edgeStrokeWeight', () => target.rendering.edgeStrokeWeight, (value) => {
    target.rendering.edgeStrokeWeight = value;
  });
  defineLegacyAccessor(target, 'edgeStrokeOpacity', () => target.rendering.edgeStrokeOpacity, (value) => {
    target.rendering.edgeStrokeOpacity = value;
  });
  defineLegacyAccessor(target, 'boilAmount', () => target.rendering.boilAmount, (value) => {
    target.rendering.boilAmount = value;
  });
  defineLegacyAccessor(target, 'texture', () => target.appearance.texture, (value) => {
    target.appearance.texture = value;
  });
  defineLegacyAccessor(target, 'sortByWidth', () => target.segmentation.sortByWidth, (value) => {
    target.segmentation.sortByWidth = value;
  });
  defineLegacyAccessor(target, 'softStrokeDensity', () => target.rendering.brushDensity, (value) => {
    target.rendering.brushDensity = value;
  });
  defineLegacyAccessor(target, 'softStrokeNoise', () => target.rendering.brushNoise, (value) => {
    target.rendering.brushNoise = value;
  });
  defineLegacyAccessor(target, 'softStrokeOpacity', () => target.rendering.brushOpacity, (value) => {
    target.rendering.brushOpacity = value;
  });
  defineLegacyAccessor(target, 'marginInset', () => target.shape.marginInset, (value) => {
    target.shape.marginInset = value;
    target.shape.margin = value > 0 || target.shape.borderWidth > 0;
  });
  defineLegacyAccessor(target, 'paletteKey', () => target.appearance.paletteKey, (value) => {
    target.appearance.paletteKey = value;
  });
  defineLegacyAccessor(target, 'chunkMinLen', () => target.segmentation.chunkMinLen, (value) => {
    target.segmentation.chunkMinLen = value;
  });
  defineLegacyAccessor(target, 'chunkMaxLen', () => target.segmentation.chunkMaxLen, (value) => {
    target.segmentation.chunkMaxLen = value;
  });
  defineLegacyAccessor(target, 'angleDivisor', () => target.rendering.angleDivisor, (value) => {
    target.rendering.angleDivisor = value;
    target.shape.shapeAngles = value === 5 ? 'sharp' : 'curved';
  });
  defineLegacyAccessor(target, 'uniformWidth', () => target.shape.uniformWidth, (value) => {
    target.shape.uniformWidth = value;
  });
  defineLegacyAccessor(target, 'uniformWidthValue', () => target.shape.uniformWidthValue, (value) => {
    target.shape.uniformWidthValue = value;
    target.shape.widthBucketValue = value;
  });
  defineLegacyAccessor(target, 'squareChunks', () => target.segmentation.segmentMode === 'superBlocks', (value) => {
    target.segmentation.segmentMode = value ? 'superBlocks' : 'standard';
  });
  defineLegacyAccessor(target, 'collisionMode', () => target.shape.collisionMode, (value) => {
    target.shape.collisionMode = value;
  });
  Object.defineProperty(target, 'toJSON', {
    enumerable: false,
    configurable: true,
    value(): SerializedFidenzaParams {
      return serializableParams({
        shape: target.shape,
        segmentation: target.segmentation,
        rendering: target.rendering,
        appearance: target.appearance,
        exploreSeed: target.exploreSeed,
      });
    },
  });
  return target;
}

function makeFidenzaParams(params: SerializedFidenzaParams): FidenzaParams {
  const target = {
    shape: params.shape,
    segmentation: params.segmentation,
    rendering: params.rendering,
    appearance: params.appearance,
    exploreSeed: params.exploreSeed,
  } as FidenzaParams;
  return attachLegacyCompatibility(target);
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

// ─── Serialization ────────────────────────────────────────────────────────────

interface SerializedPayload {
  v: 1;
  params: SerializedFidenzaParams;
}

export function serializeFidenzaParams(params: FidenzaParams): string {
  const payload: SerializedPayload = { v: 1, params: params.toJSON() as SerializedFidenzaParams };
  return LZString.compressToEncodedURIComponent(JSON.stringify(payload));
}

export function deserializeFidenzaParams(raw: string): FidenzaParams {
  if (!raw) return createFidenzaParams();
  try {
    const decompressed = LZString.decompressFromEncodedURIComponent(raw);
    if (!decompressed) return createFidenzaParams();
    const parsed: unknown = JSON.parse(decompressed);
    if (!isValidPayload(parsed)) return createFidenzaParams();
    return makeFidenzaParams(parsed.params);
  } catch {
    return createFidenzaParams();
  }
}

function isValidPayload(value: unknown): value is SerializedPayload {
  if (typeof value !== 'object' || value === null) return false;
  const obj = value as Record<string, unknown>;
  return obj['v'] === 1 && isNestedSerializedFidenzaParams(obj['params']);
}
