import LZString from 'lz-string';
import { KEEPSAKES_PALETTE_NAMES, type KeepsakesPalette } from './palettes.ts';

export const KEEPSAKES_SHAPES = [
  'Orb',
  'Block',
  'Pylon',
  'Wedge',
  'Uncut',
  'Cut',
  'Sculpted',
] as const;
export type KeepsakesShape = (typeof KEEPSAKES_SHAPES)[number];

export const KEEPSAKES_CONDITIONS = ['Solid', 'Chipped', 'Brittle'] as const;
export type KeepsakesCondition = (typeof KEEPSAKES_CONDITIONS)[number];

export const KEEPSAKES_ESSENCES = [
  'Banded',
  'Warped',
  'Axial',
  'Compressed',
  'Coaxial',
  'Sheared',
] as const;
export type KeepsakesEssence = (typeof KEEPSAKES_ESSENCES)[number];

export const KEEPSAKES_DENSITIES = ['Low', 'Medium', 'High'] as const;
export type KeepsakesDensity = (typeof KEEPSAKES_DENSITIES)[number];

export const KEEPSAKES_INTENSITIES = ['Medium', 'High'] as const;
export type KeepsakesIntensity = (typeof KEEPSAKES_INTENSITIES)[number];

export const KEEPSAKES_RADIATIONS = [
  'Directed',
  'Scattered',
  'Polarized',
  'Erratic',
] as const;
export type KeepsakesRadiation = (typeof KEEPSAKES_RADIATIONS)[number];

export const KEEPSAKES_DISTRIBUTIONS = ['Layered', 'Encapsulated'] as const;
export type KeepsakesDistribution = (typeof KEEPSAKES_DISTRIBUTIONS)[number];

export interface KeepsakesStructureState {
  seed: number;
  shape: KeepsakesShape;
  gridSize: number;
  cellSize: number;
  cameraRotateX: number;
  cameraRotateY: number;
  cameraRotateZ: number;
  drawFromZPlane: boolean;
}

export interface KeepsakesConditionState {
  seed: number;
  mode: KeepsakesCondition;
  erosionThreshold: number;
  excavationCount: number;
}

export interface KeepsakesEssenceState {
  seed: number;
  style: KeepsakesEssence;
  distribution: KeepsakesDistribution;
  layerScale: number;
  noiseAmount: number;
  normalJitter: number;
}

export interface KeepsakesPaletteState {
  seed: number;
  activePaletteName: string;
  reverseAccents: boolean;
}

export interface KeepsakesResidueState {
  seed: number;
  density: KeepsakesDensity;
  intensity: KeepsakesIntensity;
  radiation: KeepsakesRadiation;
  enabled: boolean;
}

export interface KeepsakesMaterialState {
  seed: number;
  strokeBlend: number;
  strokeWeightMin: number;
  strokeWeightMax: number;
  surfaceGrain: number;
}

export interface KeepsakesCanvasState {
  width: number;
  height: number;
  border: number;
  pixelDensity: number;
}

export interface KeepsakesParams {
  structure: KeepsakesStructureState;
  condition: KeepsakesConditionState;
  essence: KeepsakesEssenceState;
  palette: KeepsakesPaletteState;
  residue: KeepsakesResidueState;
  material: KeepsakesMaterialState;
  canvas: KeepsakesCanvasState;
  exploreSeed: number | null;
  toJSON(): SerializedKeepsakesParams;
}

export type SerializedKeepsakesParams = Pick<
  KeepsakesParams,
  'structure' | 'condition' | 'essence' | 'palette' | 'residue' | 'material' | 'canvas' | 'exploreSeed'
>;

interface SerializedPayload {
  v: 1;
  p: SerializedKeepsakesParams;
}

export const KEEPSAKES_DESIGN_WIDTH = 1000;
export const KEEPSAKES_DESIGN_HEIGHT = 1250;

export function createDefaultKeepsakesDomains(seed = 1): SerializedKeepsakesParams {
  return {
    structure: {
      seed,
      shape: 'Block',
      gridSize: 95,
      cellSize: 6.5,
      cameraRotateX: 30,
      cameraRotateY: -45,
      cameraRotateZ: 0,
      drawFromZPlane: false,
    },
    condition: {
      seed,
      mode: 'Chipped',
      erosionThreshold: 0.5,
      excavationCount: 1,
    },
    essence: {
      seed,
      style: 'Banded',
      distribution: 'Layered',
      layerScale: 1,
      noiseAmount: 120,
      normalJitter: 0,
    },
    palette: {
      seed,
      activePaletteName: 'Serenity',
      reverseAccents: false,
    },
    residue: {
      seed,
      density: 'Medium',
      intensity: 'High',
      radiation: 'Scattered',
      enabled: true,
    },
    material: {
      seed,
      strokeBlend: 0.6,
      strokeWeightMin: 0.2,
      strokeWeightMax: 2.5,
      surfaceGrain: 0.2,
    },
    canvas: {
      width: KEEPSAKES_DESIGN_WIDTH,
      height: KEEPSAKES_DESIGN_HEIGHT,
      border: 20,
      pixelDensity: 2,
    },
    exploreSeed: null,
  };
}

function cloneValue<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => cloneValue(item)) as T;
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([key, item]) => [key, cloneValue(item)]),
    ) as T;
  }
  return value;
}

function serializableParams(params: SerializedKeepsakesParams): SerializedKeepsakesParams {
  return {
    structure: cloneValue(params.structure),
    condition: cloneValue(params.condition),
    essence: cloneValue(params.essence),
    palette: cloneValue(params.palette),
    residue: cloneValue(params.residue),
    material: cloneValue(params.material),
    canvas: cloneValue(params.canvas),
    exploreSeed: params.exploreSeed,
  };
}

function makeKeepsakesParams(params: SerializedKeepsakesParams): KeepsakesParams {
  const target = {
    structure: params.structure,
    condition: params.condition,
    essence: params.essence,
    palette: params.palette,
    residue: params.residue,
    material: params.material,
    canvas: params.canvas,
    exploreSeed: params.exploreSeed,
  } as KeepsakesParams;

  Object.defineProperty(target, 'toJSON', {
    enumerable: false,
    configurable: true,
    value(this: KeepsakesParams): SerializedKeepsakesParams {
      return serializableParams({
        structure: this.structure,
        condition: this.condition,
        essence: this.essence,
        palette: this.palette,
        residue: this.residue,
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
    isPlainObject(payload['condition']) &&
    isPlainObject(payload['essence']) &&
    isPlainObject(payload['palette']) &&
    isPlainObject(payload['residue']) &&
    isPlainObject(payload['material']) &&
    isPlainObject(payload['canvas']) &&
    ('exploreSeed' in payload)
  );
}

function mergeWithDefaults(raw: unknown): SerializedKeepsakesParams {
  const baseline = createDefaultKeepsakesDomains();
  if (!isPlainObject(raw)) return baseline;
  return {
    structure: { ...baseline.structure, ...(isPlainObject(raw['structure']) ? raw['structure'] : {}) },
    condition: { ...baseline.condition, ...(isPlainObject(raw['condition']) ? raw['condition'] : {}) },
    essence: { ...baseline.essence, ...(isPlainObject(raw['essence']) ? raw['essence'] : {}) },
    palette: { ...baseline.palette, ...(isPlainObject(raw['palette']) ? raw['palette'] : {}) },
    residue: { ...baseline.residue, ...(isPlainObject(raw['residue']) ? raw['residue'] : {}) },
    material: { ...baseline.material, ...(isPlainObject(raw['material']) ? raw['material'] : {}) },
    canvas: { ...baseline.canvas, ...(isPlainObject(raw['canvas']) ? raw['canvas'] : {}) },
    exploreSeed:
      typeof raw['exploreSeed'] === 'number' || raw['exploreSeed'] === null
        ? raw['exploreSeed']
        : baseline.exploreSeed,
  };
}

export function createKeepsakesParams(): KeepsakesParams {
  return makeKeepsakesParams(createDefaultKeepsakesDomains());
}

export function setAllKeepsakesSeeds(params: KeepsakesParams, seed: number): void {
  params.structure.seed = seed;
  params.condition.seed = seed;
  params.essence.seed = seed;
  params.palette.seed = seed;
  params.residue.seed = seed;
  params.material.seed = seed;
}

export function serializeKeepsakesParams(params: KeepsakesParams): string {
  const payload: SerializedPayload = {
    v: 1,
    p: params.toJSON(),
  };
  return LZString.compressToEncodedURIComponent(JSON.stringify(payload));
}

export function deserializeKeepsakesParams(raw: string): KeepsakesParams {
  if (!raw) return createKeepsakesParams();
  try {
    const decompressed = LZString.decompressFromEncodedURIComponent(raw);
    if (!decompressed) return createKeepsakesParams();
    const parsed: unknown = JSON.parse(decompressed);
    if (!isValidPayload(parsed)) return createKeepsakesParams();
    return makeKeepsakesParams(mergeWithDefaults(parsed.p));
  } catch {
    return createKeepsakesParams();
  }
}

export function isKnownKeepsakesPalette(name: string): boolean {
  return KEEPSAKES_PALETTE_NAMES.includes(name);
}

export type { KeepsakesPalette };
