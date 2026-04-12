import LZString from 'lz-string';
import type { FieldType, FieldLayer, FieldLayerMeta, NumericMeta } from '$lib/flowfield/layers.ts';
import { FIELD_TYPES, FIELD_TYPE_SCHEMA, createDefaultLayer } from '$lib/flowfield/layers.ts';

// Re-export so all existing consumers (tests, engine, Panel) continue to work
export type { FieldType, FieldLayer, FieldLayerMeta, NumericMeta };
export { FIELD_TYPES, FIELD_TYPE_SCHEMA, createDefaultLayer };

// ─── Fidenza-specific types ───────────────────────────────────────────────────

export type RenderMode = 'superBlocks' | 'outline' | 'softShapes' | 'dots' | 'flowField';

export type TextureType =
  | 'none' | 'paper' | 'canvas' | 'filmGrain' | 'halftone'
  | 'vignette' | 'worn' | 'concrete' | 'risograph' | 'watercolor'
  | 'mezzotint' | 'scanlines';

// ─── FidenzaParams ────────────────────────────────────────────────────────────

export interface FidenzaParams extends Record<string, unknown> {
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
  collisionMode: 'noOverlap' | 'relaxed' | 'anywhereGoes';
  exploreSeed: number | null;
}

// ─── Schema types ─────────────────────────────────────────────────────────────

type NumericFidenzaKeys = {
  [K in keyof FidenzaParams]: FidenzaParams[K] extends number ? K : never;
}[keyof FidenzaParams];

type FidenzaParamMeta = Partial<Record<NumericFidenzaKeys, NumericMeta>>;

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
  softStrokeDensity: { min: 0.1,  max: 2,      step: 0.1,    label: 'Stroke density' },
  softStrokeNoise:   { min: 0,    max: 15,     step: 0.5,    label: 'Stroke noise' },
  softStrokeOpacity: { min: 10,   max: 100,    step: 5,      label: 'Stroke opacity' },
  angleDivisor:      { min: 0,    max: 10,     step: 1,      label: 'Angle divisor' },
  uniformWidthValue: { min: 1,    max: 400,    step: 1,      label: 'Uniform width value' },
} satisfies FidenzaParamMeta;

// ─── Defaults ─────────────────────────────────────────────────────────────────

export function createFidenzaParams(): FidenzaParams {
  return {
    seed:              Math.floor(Math.random() * 999999),
    canvasWidth:       1500,
    canvasHeight:      1500,
    borderWidth:       0,
    fieldLayers:       [createDefaultLayer('perlin')],
    stepLength:        5,
    maxSteps:          500,
    minCurveLength:    10,
    maxSpawnAttempts:  5000,
    maxGenerationTime: 60000,
    minWidth:          5,
    maxWidth:          100,
    widthSkew:         -0.5,
    chunkSkew:         0,
    collisionMargin:   2,
    renderMode:        'superBlocks',
    edgeStrokeWeight:  0,
    edgeStrokeOpacity: 30,
    boilAmount:        0,
    texture:           'paper',
    sortByWidth:       true,
    softStrokeDensity: 0.8,
    softStrokeNoise:   3,
    softStrokeOpacity: 50,
    marginInset:       0,
    paletteKey:        'luxe',
    chunkMinLen:       8,
    chunkMaxLen:       40,
    angleDivisor:      0,
    uniformWidth:      false,
    uniformWidthValue: 30,
    squareChunks:      false,
    collisionMode:     'noOverlap' as const,
    exploreSeed:       null,
  };
}

// ─── Serialization ────────────────────────────────────────────────────────────

interface SerializedPayload {
  v: 1;
  params: FidenzaParams;
}

export function serializeFidenzaParams(params: FidenzaParams): string {
  const payload: SerializedPayload = { v: 1, params };
  return LZString.compressToEncodedURIComponent(JSON.stringify(payload));
}

export function deserializeFidenzaParams(raw: string): FidenzaParams {
  if (!raw) return createFidenzaParams();
  try {
    const decompressed = LZString.decompressFromEncodedURIComponent(raw);
    if (!decompressed) return createFidenzaParams();
    const parsed: unknown = JSON.parse(decompressed);
    if (!isValidPayload(parsed)) return createFidenzaParams();
    return parsed.params;
  } catch {
    return createFidenzaParams();
  }
}

function isValidPayload(value: unknown): value is SerializedPayload {
  if (typeof value !== 'object' || value === null) return false;
  const obj = value as Record<string, unknown>;
  if (obj['v'] !== 1) return false;
  if (typeof obj['params'] !== 'object' || obj['params'] === null) return false;
  return true;
}
