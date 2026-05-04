import LZString from 'lz-string';
import { clamp, clampInt } from '$lib/math';
import { KEEPSAKES_PALETTE_NAMES, type KeepsakesPalette } from './palettes.ts';

export const KEEPSAKES_SHAPES = [
  'Orb',
  'Block',
  'Pylon',
  'Wedge',
  'Uncut',
  'Cut',
  'Sculpted',
  'Torus',
  'USDC Plate',
] as const;
export type Shape = (typeof KEEPSAKES_SHAPES)[number];

export const KEEPSAKES_CONDITIONS = ['Solid', 'Chipped', 'Brittle'] as const;
export type Condition = (typeof KEEPSAKES_CONDITIONS)[number];

export const KEEPSAKES_ESSENCES = [
  'Banded',
  'Warped',
  'Axial',
  'Compressed',
  'Coaxial',
  'Sheared',
] as const;
export type Essence = (typeof KEEPSAKES_ESSENCES)[number];

export const KEEPSAKES_DENSITIES = ['Low', 'Medium', 'High'] as const;
export type Density = (typeof KEEPSAKES_DENSITIES)[number];

export const KEEPSAKES_INTENSITIES = ['Medium', 'High'] as const;
export type Intensity = (typeof KEEPSAKES_INTENSITIES)[number];

export const KEEPSAKES_RADIATIONS = [
  'Directed',
  'Scattered',
  'Polarized',
  'Erratic',
  'Orbit',
  'Corona',
  'Flare',
  'Halo',
  'Fallout',
  'Radial',
] as const;
export type Radiation = (typeof KEEPSAKES_RADIATIONS)[number];

export const KEEPSAKES_DISTRIBUTIONS = ['Layered', 'Encapsulated'] as const;
export type Distribution = (typeof KEEPSAKES_DISTRIBUTIONS)[number];

export interface StructureState {
  seed: number;
  shape: Shape;
  gridSize: number;
  cellSize: number;
  cameraRotateX: number;
  cameraRotateY: number;
  cameraRotateZ: number;
  drawFromZPlane: boolean;
}

export interface ConditionState {
  seed: number;
  mode: Condition;
  erosionThreshold: number;
  excavationCount: number;
}

export interface EssenceState {
  seed: number;
  style: Essence;
  distribution: Distribution;
  layerScale: number;
  noiseAmount: number;
  normalJitter: number;
}

export interface PaletteState {
  seed: number;
  activePaletteName: string;
  reverseAccents: boolean;
}

export interface ResidueState {
  seed: number;
  density: Density;
  intensity: Intensity;
  radiation: Radiation;
  enabled: boolean;
}

export interface MaterialState {
  seed: number;
  strokeBlend: number;
  strokeWeightMin: number;
  strokeWeightMax: number;
  surfaceGrain: number;
}

export interface CanvasState {
  width: number;
  height: number;
  border: number;
  pixelDensity: number;
}

export interface KeepsakesParams {
  structure: StructureState;
  condition: ConditionState;
  essence: EssenceState;
  palette: PaletteState;
  residue: ResidueState;
  material: MaterialState;
  canvas: CanvasState;
  exploreSeed: number | null;
  toJSON(): SerializedParams;
}

export type SerializedParams = Pick<
  KeepsakesParams,
  | 'structure'
  | 'condition'
  | 'essence'
  | 'palette'
  | 'residue'
  | 'material'
  | 'canvas'
  | 'exploreSeed'
>;

interface SerializedPayload {
  v: 1;
  p: SerializedParams;
}

export const KEEPSAKES_DESIGN_WIDTH = 1000;
export const KEEPSAKES_DESIGN_HEIGHT = 1250;

export function createDefaultKeepsakesDomains(seed = 1): SerializedParams {
  return {
    structure: {
      seed,
      shape: 'Block',
      gridSize: 96,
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
      Object.entries(value as Record<string, unknown>).map(([key, item]) => [
        key,
        cloneValue(item),
      ]),
    ) as T;
  }
  return value;
}

function serializableParams(params: SerializedParams): SerializedParams {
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

function makeKeepsakesParams(params: SerializedParams): KeepsakesParams {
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
    value(this: KeepsakesParams): SerializedParams {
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
    'exploreSeed' in payload
  );
}

function oneOf<T extends readonly string[]>(
  value: unknown,
  values: T,
  fallback: T[number],
): T[number] {
  return typeof value === 'string' && (values as readonly string[]).includes(value)
    ? (value as T[number])
    : fallback;
}

function finiteNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function finiteBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function seedValue(value: unknown, fallback: number): number {
  return clampInt(finiteNumber(value, fallback), 0, 0xffff_ffff);
}

function numberValue(value: unknown, fallback: number, min: number, max: number): number {
  return clamp(finiteNumber(value, fallback), min, max);
}

function integerValue(value: unknown, fallback: number, min: number, max: number): number {
  return clampInt(finiteNumber(value, fallback), min, max);
}

function paletteNameValue(value: unknown, fallback: string): string {
  return typeof value === 'string' && KEEPSAKES_PALETTE_NAMES.includes(value) ? value : fallback;
}

function mergeWithDefaults(raw: unknown): SerializedParams {
  const baseline = createDefaultKeepsakesDomains();
  if (!isPlainObject(raw)) return baseline;
  const structure = isPlainObject(raw['structure']) ? raw['structure'] : {};
  const condition = isPlainObject(raw['condition']) ? raw['condition'] : {};
  const essence = isPlainObject(raw['essence']) ? raw['essence'] : {};
  const palette = isPlainObject(raw['palette']) ? raw['palette'] : {};
  const residue = isPlainObject(raw['residue']) ? raw['residue'] : {};
  const material = isPlainObject(raw['material']) ? raw['material'] : {};
  const canvas = isPlainObject(raw['canvas']) ? raw['canvas'] : {};
  const strokeWeightMin = numberValue(
    material['strokeWeightMin'],
    baseline.material.strokeWeightMin,
    0,
    4,
  );
  const strokeWeightMax = Math.max(
    strokeWeightMin,
    numberValue(material['strokeWeightMax'], baseline.material.strokeWeightMax, 0, 6),
  );
  return {
    structure: {
      seed: seedValue(structure['seed'], baseline.structure.seed),
      shape: oneOf(structure['shape'], KEEPSAKES_SHAPES, baseline.structure.shape),
      gridSize: integerValue(structure['gridSize'], baseline.structure.gridSize, 8, 128),
      cellSize: numberValue(structure['cellSize'], baseline.structure.cellSize, 1, 100),
      cameraRotateX: numberValue(
        structure['cameraRotateX'],
        baseline.structure.cameraRotateX,
        -360,
        360,
      ),
      cameraRotateY: numberValue(
        structure['cameraRotateY'],
        baseline.structure.cameraRotateY,
        -360,
        360,
      ),
      cameraRotateZ: numberValue(
        structure['cameraRotateZ'],
        baseline.structure.cameraRotateZ,
        -360,
        360,
      ),
      drawFromZPlane: finiteBoolean(structure['drawFromZPlane'], baseline.structure.drawFromZPlane),
    },
    condition: {
      seed: seedValue(condition['seed'], baseline.condition.seed),
      mode: oneOf(condition['mode'], KEEPSAKES_CONDITIONS, baseline.condition.mode),
      erosionThreshold: numberValue(
        condition['erosionThreshold'],
        baseline.condition.erosionThreshold,
        0,
        1,
      ),
      excavationCount: integerValue(
        condition['excavationCount'],
        baseline.condition.excavationCount,
        0,
        8,
      ),
    },
    essence: {
      seed: seedValue(essence['seed'], baseline.essence.seed),
      style: oneOf(essence['style'], KEEPSAKES_ESSENCES, baseline.essence.style),
      distribution: oneOf(
        essence['distribution'],
        KEEPSAKES_DISTRIBUTIONS,
        baseline.essence.distribution,
      ),
      layerScale: numberValue(essence['layerScale'], baseline.essence.layerScale, 0.05, 4),
      noiseAmount: numberValue(essence['noiseAmount'], baseline.essence.noiseAmount, 0, 1_000),
      normalJitter: numberValue(essence['normalJitter'], baseline.essence.normalJitter, 0, 1),
    },
    palette: {
      seed: seedValue(palette['seed'], baseline.palette.seed),
      activePaletteName: paletteNameValue(
        palette['activePaletteName'],
        baseline.palette.activePaletteName,
      ),
      reverseAccents: finiteBoolean(palette['reverseAccents'], baseline.palette.reverseAccents),
    },
    residue: {
      seed: seedValue(residue['seed'], baseline.residue.seed),
      density: oneOf(residue['density'], KEEPSAKES_DENSITIES, baseline.residue.density),
      intensity: oneOf(residue['intensity'], KEEPSAKES_INTENSITIES, baseline.residue.intensity),
      radiation: oneOf(residue['radiation'], KEEPSAKES_RADIATIONS, baseline.residue.radiation),
      enabled: finiteBoolean(residue['enabled'], baseline.residue.enabled),
    },
    material: {
      seed: seedValue(material['seed'], baseline.material.seed),
      strokeBlend: numberValue(material['strokeBlend'], baseline.material.strokeBlend, 0, 1),
      strokeWeightMin,
      strokeWeightMax,
      surfaceGrain: numberValue(material['surfaceGrain'], baseline.material.surfaceGrain, 0, 1),
    },
    canvas: {
      width: integerValue(canvas['width'], baseline.canvas.width, 1, 8_000),
      height: integerValue(canvas['height'], baseline.canvas.height, 1, 8_000),
      border: numberValue(canvas['border'], baseline.canvas.border, 0, 1_000),
      pixelDensity: numberValue(canvas['pixelDensity'], baseline.canvas.pixelDensity, 1, 4),
    },
    exploreSeed:
      (typeof raw['exploreSeed'] === 'number' && Number.isFinite(raw['exploreSeed'])) ||
      raw['exploreSeed'] === null
        ? raw['exploreSeed'] === null
          ? null
          : Math.max(0, Math.floor(raw['exploreSeed']))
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
