import LZString from 'lz-string';

export const TRICHRO_SETUP_PROFILES = [
  'simplify',
  'illustrative',
  'graphic',
  'complexWarped',
] as const;
export type TrichroSetupProfile = (typeof TRICHRO_SETUP_PROFILES)[number];

export const TRICHRO_PALETTE_MODES = ['authored', 'generative', 'bw'] as const;
export type TrichroPaletteMode = (typeof TRICHRO_PALETTE_MODES)[number];

export const TRICHRO_DIRECTIONS = [
  'up',
  'down',
  'left',
  'right',
  'upLeft',
  'upRight',
  'downLeft',
  'downRight',
] as const;
export type TrichroDirection = (typeof TRICHRO_DIRECTIONS)[number];

export const TRICHRO_LABEL_LIGHTNESS_OFFSET_MODES = ['default', 'diagonal', 'zeroed'] as const;
export type TrichroLabelLightnessOffsetsMode =
  (typeof TRICHRO_LABEL_LIGHTNESS_OFFSET_MODES)[number];

export const TRICHRO_PALETTE_RANGE_VALUES = [10, 40, 70, 100] as const;
export type TrichroPaletteRangeValue = (typeof TRICHRO_PALETTE_RANGE_VALUES)[number];

export interface TrichroPaletteDefinition {
  name: string;
  theme: 'Calm' | 'Assertive' | 'Rich' | 'Toasty' | 'Chilled';
  bg: string;
  line: string;
  stroke: string;
  base: string[];
  accent: string[];
  generative?: boolean;
}

export const TRICHRO_PALETTES: readonly TrichroPaletteDefinition[] = [
  {
    name: 'Chalks',
    theme: 'Calm',
    bg: '#e9e1cc',
    line: '#070707',
    stroke: '#e9e1cc',
    base: ['#e9e1cc'],
    accent: ['#2e5c53', '#d69c88', '#f8b97c', '#e26b48', '#9fbfcb'],
  },
  {
    name: 'Morning Sun In A Dusty Room',
    theme: 'Toasty',
    bg: '#272125',
    line: '#0b090a',
    stroke: '#ece1cf',
    base: ['#d1ada9'],
    accent: ['#272125', '#7f5076', '#de5c4b', '#e6922b', '#ece1cf', '#ece1cf', '#ece1cf', '#4f707f'],
  },
  {
    name: 'Jazz',
    theme: 'Rich',
    bg: '#e9dcce',
    line: '#070707',
    stroke: '#2f2a1e',
    base: ['#e9e1cc'],
    accent: ['#dc5b3d', '#08739b', '#e69335', '#e08572'],
    generative: true,
  },
  {
    name: 'Beach',
    theme: 'Calm',
    bg: '#ddc7b1',
    line: '#131f2a',
    stroke: '#f4e8dc',
    base: ['#ece1cf'],
    accent: ['#0f2f24', '#3c534b', '#45525c', '#b2780f', '#d6966a', '#a2b6ad'],
  },
  {
    name: 'Beige Box',
    theme: 'Assertive',
    bg: '#1d1e20',
    line: '#1d1e20',
    stroke: '#c96997',
    base: ['#e08f38'],
    accent: ['#7f716c', '#679e6b', '#6889ba', '#db6438', '#c96997', '#e7cb52'],
  },
  {
    name: 'Master',
    theme: 'Rich',
    bg: '#d7d2c9',
    line: '#25211d',
    stroke: '#e8dddc',
    base: ['#98aea0'],
    accent: ['#b9792a', '#9fc6e1', '#7287a4', '#25574a', '#98aea0', '#e35a2e'],
  },
  {
    name: 'New York Autumn',
    theme: 'Calm',
    bg: '#e4d7cb',
    line: '#141517',
    stroke: '#eecd91',
    base: ['#e6d4c7', '#ebe1d1'],
    accent: ['#3e5e57', '#bcb174', '#4b79a0', '#5f4c30', '#e0c0b0', '#e4af50', '#eecc61', '#b7555a', '#af474a'],
  },
  {
    name: 'The Coast',
    theme: 'Calm',
    bg: '#cdc8c1',
    line: '#1d1c1c',
    stroke: '#e4c98b',
    base: ['#dfd8cd', '#b4b3b1'],
    accent: ['#244a41', '#739154', '#e4c98b', '#e2b8bb', '#d3eaf1', '#5c93c7', '#72a09f', '#af474a'],
  },
  {
    name: 'Aged',
    theme: 'Toasty',
    bg: '#eadcbb',
    line: '#282625',
    stroke: '#f0ebe0',
    base: ['#ebe5d6', '#eadcbb', '#dbcca9', '#c0b291'],
    accent: ['#d97142', '#447d5b', '#aa3631', '#e3a841', '#d3b29f', '#32626f'],
  },
  {
    name: 'Ink & Colour',
    theme: 'Assertive',
    bg: '#d0d3d7',
    line: '#1b201d',
    stroke: '#f1f0ee',
    base: ['#dfe0e2'],
    accent: ['#4e4374', '#e8abb5', '#33584b', '#d94c41', '#1e2b3b', '#b5843c', '#c4c9cf'],
  },
  {
    name: 'Oranges',
    theme: 'Rich',
    bg: '#f8ecd2',
    line: '#08170f',
    stroke: '#fefcf7',
    base: ['#f3b0af'],
    accent: ['#1d4249', '#7b7432', '#e87737', '#e39226', '#f5efe0'],
  },
  {
    name: 'Henri',
    theme: 'Chilled',
    bg: '#e7decf',
    line: '#221f20',
    stroke: '#d78c7a',
    base: ['#f1dfc6'],
    accent: ['#2a646f', '#1e4c4a', '#e9af5f', '#8cacb7', '#295d7c'],
  },
  {
    name: 'Rand-ey',
    theme: 'Assertive',
    bg: '#d8d2c4',
    line: '#151418',
    stroke: '#e6e0d2',
    base: ['#e9d9d2'],
    accent: ['#cb4343', '#2b5f8d', '#745892', '#f0990f', '#138161', '#686e6e'],
  },
  {
    name: 'Olivetti',
    theme: 'Rich',
    bg: '#1d1e20',
    line: '#1d1e20',
    stroke: '#e08f38',
    base: ['#726e6d', '#e2ddcd'],
    accent: ['#e08f38', '#679e6b', '#6889ba', '#db6438', '#c96997', '#e9c835'],
  },
  {
    name: 'Toddler',
    theme: 'Rich',
    bg: '#d5c4be',
    line: '#08170f',
    stroke: '#08170f',
    base: ['#9e9995', '#ede9e1'],
    accent: ['#1c3673', '#5f4e5a', '#ce393a', '#767650', '#f17941', '#e9ab25'],
  },
] as const;

export const TRICHRO_PALETTE_NAMES = TRICHRO_PALETTES.map((palette) => palette.name) as string[];

export interface TrichroStructureState {
  seed: number;
  setupProfile: TrichroSetupProfile;
  gridCellSize: number;
  maxShapeWidthCells: number;
  maxShapeHeightCells: number;
  maxStepCount: number;
  extrusionNoiseScale: number;
  widthNoiseScale: number;
  heightNoiseScale: number;
  extrusionLengthWeights: Array<[number, number]>;
  forcedExtrusionDirection: TrichroDirection | null;
  forcedStepDirection: TrichroDirection | null;
  boxShapeWeight: number;
  steppedShapeWeight: number;
  cutCornerShapeWeight: number;
  targetFillPercent: number;
  groupSkipChance: number;
  polygonPruneChance: number;
  echoCopyChance: number;
  maxEchoCopies: number;
  enableGridReplication: boolean;
  replicationTileSize: [number, number];
  allowFractionalExtrusions: boolean;
  rejectNearFrame: boolean;
  frameThresholdPx: number;
  frameThresholdWarp: number;
  frameNoiseScale: number;
  applyDetailPass: boolean;
  detailNoiseThreshold: number;
  detailNoiseScale: number;
  separatePaletteVariants: boolean;
  centroidChance: number;
}

export interface TrichroPaletteState {
  seed: number;
  activePaletteName: string;
  paletteMode: TrichroPaletteMode;
  fieldTension: number;
  variantRangeBase: TrichroPaletteRangeValue;
  variantRangeAlt: TrichroPaletteRangeValue;
  divisionsX: number;
  divisionsY: number;
  singlePaletteMode: boolean;
  lightnessJitter: number;
  lightnessNoiseScale: number;
  labelLightnessOffsetsMode: TrichroLabelLightnessOffsetsMode;
}

export interface TrichroLineState {
  seed: number;
  outlineChance: number;
  strokeBorder: boolean;
  lineThickness: number;
  lineContrast: number;
  shadingStrength: number;
}

export interface TrichroDisplacementState {
  seed: number;
  enableWarp: boolean;
  warpScale: number;
  warpStrength: number;
  enableSpiralize: boolean;
  spiralizeScale: number;
  spiralizeStrength: number;
  spiralMapScale: number;
  enableWaveNoiseMap: boolean;
  enableWaveWarpX: boolean;
  enableWaveWarpY: boolean;
  enableWaveOffAxisX: boolean;
  enableWaveOffAxisY: boolean;
  waveWarpXMultiplier: number;
  waveWarpYMultiplier: number;
  waveWarpDivisor: number;
  enablePaletteSwap: boolean;
  paletteSwapScale: number;
  paletteSwapWidth: number;
  paletteSwapOffset: number;
}

export interface TrichroOverlayState {
  seed: number;
  drawGrid: boolean;
  drawGridDivisions: 1 | 2 | 3;
  gridBleedThroughChance: number;
  gridLineWeight: number;
}

export interface TrichroParams {
  structure: TrichroStructureState;
  palette: TrichroPaletteState;
  line: TrichroLineState;
  displacement: TrichroDisplacementState;
  overlay: TrichroOverlayState;
  exploreSeed: number | null;
  toJSON(): SerializedTrichroParams;
}

export type SerializedTrichroParams = Pick<
  TrichroParams,
  'structure' | 'palette' | 'line' | 'displacement' | 'overlay' | 'exploreSeed'
>;

interface SerializedPayload {
  v: 1;
  p: SerializedTrichroParams;
}

const DEFAULT_EXTRUSION_LENGTH_WEIGHTS: Array<[number, number]> = [
  [2, 0],
  [1, 0.5],
  [2, 1],
  [1, 1.5],
  [2, 2],
];

export function createDefaultTrichroDomains(
  seed = Math.floor(Math.random() * 0x3fffffff),
): SerializedTrichroParams {
  return {
    structure: {
      seed,
      setupProfile: 'graphic',
      gridCellSize: 74,
      maxShapeWidthCells: 3,
      maxShapeHeightCells: 6,
      maxStepCount: 4,
      extrusionNoiseScale: 140,
      widthNoiseScale: 10,
      heightNoiseScale: 10,
      extrusionLengthWeights: DEFAULT_EXTRUSION_LENGTH_WEIGHTS.map((entry) => [...entry]),
      forcedExtrusionDirection: null,
      forcedStepDirection: null,
      boxShapeWeight: 2,
      steppedShapeWeight: 2,
      cutCornerShapeWeight: 2,
      targetFillPercent: 99.5,
      groupSkipChance: 0,
      polygonPruneChance: 35,
      echoCopyChance: 15,
      maxEchoCopies: 2,
      enableGridReplication: false,
      replicationTileSize: [4, 6],
      allowFractionalExtrusions: false,
      rejectNearFrame: true,
      frameThresholdPx: 80,
      frameThresholdWarp: 1,
      frameNoiseScale: 80,
      applyDetailPass: true,
      detailNoiseThreshold: 0.14,
      detailNoiseScale: 1,
      separatePaletteVariants: false,
      centroidChance: 70,
    },
    palette: {
      seed,
      activePaletteName: 'Chalks',
      paletteMode: 'authored',
      fieldTension: 100,
      variantRangeBase: 100,
      variantRangeAlt: 100,
      divisionsX: 2,
      divisionsY: 0,
      singlePaletteMode: false,
      lightnessJitter: 0.15,
      lightnessNoiseScale: 50,
      labelLightnessOffsetsMode: 'default',
    },
    line: {
      seed,
      outlineChance: 100,
      strokeBorder: false,
      lineThickness: 0,
      lineContrast: 0,
      shadingStrength: 0.6,
    },
    displacement: {
      seed,
      enableWarp: false,
      warpScale: 2.5,
      warpStrength: 1,
      enableSpiralize: false,
      spiralizeScale: 1,
      spiralizeStrength: 0.6,
      spiralMapScale: 1000,
      enableWaveNoiseMap: true,
      enableWaveWarpX: false,
      enableWaveWarpY: true,
      enableWaveOffAxisX: false,
      enableWaveOffAxisY: false,
      waveWarpXMultiplier: 1,
      waveWarpYMultiplier: 1,
      waveWarpDivisor: 1,
      enablePaletteSwap: false,
      paletteSwapScale: 0.02,
      paletteSwapWidth: 0.2,
      paletteSwapOffset: 0.001,
    },
    overlay: {
      seed,
      drawGrid: true,
      drawGridDivisions: 2,
      gridBleedThroughChance: 18,
      gridLineWeight: 0.9,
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

function serializableParams(params: SerializedTrichroParams): SerializedTrichroParams {
  return {
    structure: cloneValue(params.structure),
    palette: cloneValue(params.palette),
    line: cloneValue(params.line),
    displacement: cloneValue(params.displacement),
    overlay: cloneValue(params.overlay),
    exploreSeed: params.exploreSeed,
  };
}

function makeTrichroParams(params: SerializedTrichroParams): TrichroParams {
  const target = {
    structure: params.structure,
    palette: params.palette,
    line: params.line,
    displacement: params.displacement,
    overlay: params.overlay,
    exploreSeed: params.exploreSeed,
  } as TrichroParams;

  Object.defineProperty(target, 'toJSON', {
    enumerable: false,
    configurable: true,
    value(this: TrichroParams): SerializedTrichroParams {
      return serializableParams({
        structure: this.structure,
        palette: this.palette,
        line: this.line,
        displacement: this.displacement,
        overlay: this.overlay,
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
    isPlainObject(payload['palette']) &&
    isPlainObject(payload['line']) &&
    isPlainObject(payload['displacement']) &&
    isPlainObject(payload['overlay']) &&
    ('exploreSeed' in payload)
  );
}

function mergeWithDefaults(raw: unknown): SerializedTrichroParams {
  const baseline = createDefaultTrichroDomains();
  if (!isPlainObject(raw)) return baseline;
  return {
    structure: { ...baseline.structure, ...(isPlainObject(raw['structure']) ? raw['structure'] : {}) },
    palette: { ...baseline.palette, ...(isPlainObject(raw['palette']) ? raw['palette'] : {}) },
    line: { ...baseline.line, ...(isPlainObject(raw['line']) ? raw['line'] : {}) },
    displacement: {
      ...baseline.displacement,
      ...(isPlainObject(raw['displacement']) ? raw['displacement'] : {}),
    },
    overlay: { ...baseline.overlay, ...(isPlainObject(raw['overlay']) ? raw['overlay'] : {}) },
    exploreSeed:
      typeof raw['exploreSeed'] === 'number' || raw['exploreSeed'] === null
        ? raw['exploreSeed']
        : baseline.exploreSeed,
  };
}

export function createTrichroParams(): TrichroParams {
  return makeTrichroParams(createDefaultTrichroDomains());
}

export function setAllTrichroSeeds(params: TrichroParams, seed: number): void {
  params.structure.seed = seed;
  params.palette.seed = seed;
  params.line.seed = seed;
  params.displacement.seed = seed;
  params.overlay.seed = seed;
}

export function getCombinedSeed(params: Readonly<TrichroParams>): number {
  return params.structure.seed + params.palette.seed * 0.17 + params.line.seed * 0.031;
}

export function shouldDesaturate(params: Readonly<TrichroParams>): boolean {
  return params.palette.paletteMode === 'bw';
}

export function getTrichroPalette(name: string): TrichroPaletteDefinition {
  const palette = TRICHRO_PALETTES.find((candidate) => candidate.name === name) ?? TRICHRO_PALETTES[0];
  if (!palette) {
    throw new Error('Trichro palettes are not configured');
  }
  return palette;
}

export function serializeTrichroParams(params: TrichroParams): string {
  const payload: SerializedPayload = {
    v: 1,
    p: params.toJSON(),
  };
  return LZString.compressToEncodedURIComponent(JSON.stringify(payload));
}

export function deserializeTrichroParams(raw: string): TrichroParams {
  if (!raw) return createTrichroParams();
  try {
    const decompressed = LZString.decompressFromEncodedURIComponent(raw);
    if (!decompressed) return createTrichroParams();
    const parsed: unknown = JSON.parse(decompressed);
    if (!isValidPayload(parsed)) return createTrichroParams();
    return makeTrichroParams(mergeWithDefaults(parsed.p));
  } catch {
    return createTrichroParams();
  }
}
