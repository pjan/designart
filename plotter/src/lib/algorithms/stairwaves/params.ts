import LZString from 'lz-string';
import { STAIRWAVES_PALETTE_NAMES, type StairwavesPaletteName } from './palettes.ts';

export const STAIRWAVES_WAVE_COUNTS = ['Low', 'Medium', 'High'] as const;
export type StairwavesWaveCount = (typeof STAIRWAVES_WAVE_COUNTS)[number];

export const STAIRWAVES_TURBULENCE_VALUES = ['Low', 'Medium', 'High'] as const;
export type StairwavesTurbulence = (typeof STAIRWAVES_TURBULENCE_VALUES)[number];

export const STAIRWAVES_BOOLEAN_TRAITS = ['FALSE', 'TRUE'] as const;
export type StairwavesBooleanTrait = (typeof STAIRWAVES_BOOLEAN_TRAITS)[number];

export interface StairwavesStructureState {
  seed: number;
  waveCount: StairwavesWaveCount;
  targetWaveCount: number;
  topMarginRatio: number;
  bottomMarginRatio: number;
}

export interface StairwavesContourState {
  seed: number;
  turbulence: StairwavesTurbulence;
  controlPointCount: number;
  noiseScale: number;
  noiseAmplitude: number;
  repairStrength: number;
}

export interface StairwavesPaletteState {
  seed: number;
  activePaletteName: StairwavesPaletteName | string;
  sequenceOffset: number;
  preserveSandSeaSpecialCase: boolean;
}

export interface StairwavesOutlineState {
  seed: number;
  enabled: boolean;
  weight: number;
}

export interface StairwavesSurfaceState {
  seed: number;
  unevenSurface: StairwavesBooleanTrait;
  hatchDensity: number;
  hatchAlpha: number;
  shadowDensity: number;
  shadowDepth: number;
  shadowAlphaMin: number;
  shadowAlphaMax: number;
}

export interface StairwavesMaterialState {
  seed: number;
  frameThickness: number;
  grainAmount: number;
  grainBias: number;
  pixelDensity: number;
  background: string;
}

export interface StairwavesCanvasState {
  width: number;
  height: number;
}

export interface StairwavesParams {
  structure: StairwavesStructureState;
  contour: StairwavesContourState;
  palette: StairwavesPaletteState;
  outline: StairwavesOutlineState;
  surface: StairwavesSurfaceState;
  material: StairwavesMaterialState;
  canvas: StairwavesCanvasState;
  exploreSeed: number | null;
  toJSON(): SerializedStairwavesParams;
}

export type SerializedStairwavesParams = Pick<
  StairwavesParams,
  'structure' | 'contour' | 'palette' | 'outline' | 'surface' | 'material' | 'canvas' | 'exploreSeed'
>;

interface SerializedPayload {
  v: 1;
  p: SerializedStairwavesParams;
}

export const STAIRWAVES_DESIGN_SIZE = 1000;

export function createDefaultStairwavesDomains(seed = 1): SerializedStairwavesParams {
  return {
    structure: {
      seed,
      waveCount: 'Medium',
      targetWaveCount: 10,
      topMarginRatio: 1 / 15,
      bottomMarginRatio: 29 / 30,
    },
    contour: {
      seed,
      turbulence: 'Medium',
      controlPointCount: 4,
      noiseScale: 1,
      noiseAmplitude: 1,
      repairStrength: 1,
    },
    palette: {
      seed,
      activePaletteName: 'Sand & Sea',
      sequenceOffset: 0,
      preserveSandSeaSpecialCase: true,
    },
    outline: {
      seed,
      enabled: true,
      weight: 10,
    },
    surface: {
      seed,
      unevenSurface: 'FALSE',
      hatchDensity: 380,
      hatchAlpha: 150,
      shadowDensity: 300,
      shadowDepth: 250,
      shadowAlphaMin: 10,
      shadowAlphaMax: 35,
    },
    material: {
      seed,
      frameThickness: STAIRWAVES_DESIGN_SIZE / 15,
      grainAmount: 30,
      grainBias: -25,
      pixelDensity: 2,
      background: '#ffffff',
    },
    canvas: {
      width: STAIRWAVES_DESIGN_SIZE,
      height: STAIRWAVES_DESIGN_SIZE,
    },
    exploreSeed: null,
  };
}

function cloneValue<T>(value: T): T {
  if (Array.isArray(value)) return value.map((item) => cloneValue(item)) as T;
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([key, item]) => [key, cloneValue(item)]),
    ) as T;
  }
  return value;
}

function serializableParams(params: SerializedStairwavesParams): SerializedStairwavesParams {
  return {
    structure: cloneValue(params.structure),
    contour: cloneValue(params.contour),
    palette: cloneValue(params.palette),
    outline: cloneValue(params.outline),
    surface: cloneValue(params.surface),
    material: cloneValue(params.material),
    canvas: cloneValue(params.canvas),
    exploreSeed: params.exploreSeed,
  };
}

function makeStairwavesParams(params: SerializedStairwavesParams): StairwavesParams {
  const target = {
    structure: params.structure,
    contour: params.contour,
    palette: params.palette,
    outline: params.outline,
    surface: params.surface,
    material: params.material,
    canvas: params.canvas,
    exploreSeed: params.exploreSeed,
  } as StairwavesParams;

  Object.defineProperty(target, 'toJSON', {
    enumerable: false,
    configurable: true,
    value(this: StairwavesParams): SerializedStairwavesParams {
      return serializableParams({
        structure: this.structure,
        contour: this.contour,
        palette: this.palette,
        outline: this.outline,
        surface: this.surface,
        material: this.material,
        canvas: this.canvas,
        exploreSeed: this.exploreSeed,
      });
    },
  });

  return target;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidPayload(value: unknown): value is SerializedPayload {
  if (!isPlainObject(value) || value['v'] !== 1 || !isPlainObject(value['p'])) return false;
  const payload = value['p'];
  return (
    isPlainObject(payload['structure']) &&
    isPlainObject(payload['contour']) &&
    isPlainObject(payload['palette']) &&
    isPlainObject(payload['outline']) &&
    isPlainObject(payload['surface']) &&
    isPlainObject(payload['material']) &&
    isPlainObject(payload['canvas']) &&
    ('exploreSeed' in payload)
  );
}

function validPaletteName(value: unknown): string {
  return typeof value === 'string' && STAIRWAVES_PALETTE_NAMES.includes(value as StairwavesPaletteName)
    ? value
    : 'Sand & Sea';
}

function mergeWithDefaults(raw: unknown): SerializedStairwavesParams {
  const baseline = createDefaultStairwavesDomains();
  if (!isPlainObject(raw)) return baseline;
  const paletteRaw = isPlainObject(raw['palette']) ? raw['palette'] : {};
  return {
    structure: { ...baseline.structure, ...(isPlainObject(raw['structure']) ? raw['structure'] : {}) },
    contour: { ...baseline.contour, ...(isPlainObject(raw['contour']) ? raw['contour'] : {}) },
    palette: {
      ...baseline.palette,
      ...paletteRaw,
      activePaletteName: validPaletteName(paletteRaw['activePaletteName']),
    },
    outline: { ...baseline.outline, ...(isPlainObject(raw['outline']) ? raw['outline'] : {}) },
    surface: { ...baseline.surface, ...(isPlainObject(raw['surface']) ? raw['surface'] : {}) },
    material: { ...baseline.material, ...(isPlainObject(raw['material']) ? raw['material'] : {}) },
    canvas: { ...baseline.canvas, ...(isPlainObject(raw['canvas']) ? raw['canvas'] : {}) },
    exploreSeed:
      typeof raw['exploreSeed'] === 'number' || raw['exploreSeed'] === null
        ? raw['exploreSeed']
        : baseline.exploreSeed,
  };
}

export function createStairwavesParams(): StairwavesParams {
  return makeStairwavesParams(createDefaultStairwavesDomains());
}

export function setAllStairwavesSeeds(params: StairwavesParams, seed: number): void {
  params.structure.seed = seed;
  params.contour.seed = seed;
  params.palette.seed = seed;
  params.outline.seed = seed;
  params.surface.seed = seed;
  params.material.seed = seed;
  params.exploreSeed = null;
}

export function serializeStairwavesParams(params: StairwavesParams): string {
  return LZString.compressToEncodedURIComponent(
    JSON.stringify({
      v: 1,
      p: params.toJSON(),
    } satisfies SerializedPayload),
  );
}

export function deserializeStairwavesParams(raw: string): StairwavesParams {
  try {
    const json = LZString.decompressFromEncodedURIComponent(raw);
    if (!json) return createStairwavesParams();
    const parsed = JSON.parse(json) as unknown;
    if (!isValidPayload(parsed)) return createStairwavesParams();
    return makeStairwavesParams(mergeWithDefaults(parsed.p));
  } catch {
    return createStairwavesParams();
  }
}
