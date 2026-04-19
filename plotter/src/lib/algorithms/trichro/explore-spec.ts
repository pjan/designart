import type { ExploreSpec, ExploreTraitsState, TraitSpec } from '$algorithms/types.ts';
import { DualHashRandom } from './prng.ts';
import { TRICHRO_DESIGN_HEIGHT, TRICHRO_DESIGN_WIDTH } from './scene.ts';
import {
  createDefaultTrichroDomains,
  type SerializedTrichroParams,
  type TrichroDirection,
  type TrichroParams,
  type TrichroSetupProfile,
} from './params.ts';

export interface TrichroTraits {
  palette: string;
  lineWork: string;
  baseScale: string;
  genomeBase: string;
  packerBias: string;
  displacement: string;
  paletteRange: string;
  shadingDepth: string;
  directionality: string;
  genPaletteBias: string;
  allowedCurvature: string;
  colourUniformity: string;
  colourIntersectionRange: string;
  edgeMode: string;
  borderMode: string;
}

export const TRICHRO_TRAIT_ORDER: (keyof TrichroTraits)[] = [
  'palette',
  'genomeBase',
  'baseScale',
  'lineWork',
  'displacement',
  'directionality',
  'allowedCurvature',
  'packerBias',
  'paletteRange',
  'shadingDepth',
  'genPaletteBias',
  'colourUniformity',
  'colourIntersectionRange',
  'edgeMode',
  'borderMode',
];

export const TRICHRO_TRAIT_LABELS: Record<keyof TrichroTraits, string> = {
  palette: 'Palette',
  lineWork: 'Line Work',
  baseScale: 'Base Scale',
  genomeBase: 'Genome Base',
  packerBias: 'Packer Bias',
  displacement: 'Displacement',
  paletteRange: 'Palette Range',
  shadingDepth: 'Shading Depth',
  directionality: 'Directionality',
  genPaletteBias: 'Gen Palette Bias',
  allowedCurvature: 'Allowed Curvature',
  colourUniformity: 'Colour Uniformity',
  colourIntersectionRange: 'Colour Intersection Range',
  edgeMode: 'Edge Mode',
  borderMode: 'Border Mode',
};

const TRAIT_VALUES = {
  palette: [
    'B&W',
    'Generative',
    'Chalks',
    'Morning Sun In A Dusty Room',
    'Beach',
    'Beige Box',
    'Master',
    'New York Autumn',
    'The Coast',
    'Aged',
    'Ink & Colour',
    'Oranges',
    'Henri',
    'Rand-ey',
    'Olivetti',
    'Toddler',
  ],
  lineWork: ['No', 'Yes'],
  baseScale: ['Micro', 'Tiny', 'Small', 'Medium', 'Large', 'Huge'],
  genomeBase: ['Simplify', 'Illustrative', 'Graphic', 'Complex & Warped'],
  packerBias: ['Filtered', 'Echo', 'Destructured', 'Sample & Hold'],
  displacement: ['Imperfect', 'Fluids', 'Advections', 'No Limits'],
  paletteRange: ['Tiny', 'Very High', 'Full'],
  shadingDepth: ['Screenprint', 'Very Low', 'Low', 'Medium', 'High', 'Very High', 'Huge'],
  directionality: [
    'Very Loose',
    'Loose',
    'Medium',
    'Tight',
    'Very Tight',
    'Almost Forced',
    'Forced',
  ],
  genPaletteBias: ['N/A', 'Calm', 'Assertive', 'Rich', 'Toasty', 'Chilled'],
  allowedCurvature: ['Rigid', 'Single Axis', 'Oroborous'],
  colourUniformity: ['None', 'Medium', 'High'],
  colourIntersectionRange: ['1 to 1', 'Shuffle', 'Low', 'Medium', 'High'],
  edgeMode: ['Avoid', 'Allow', 'Seek'],
  borderMode: ['None', 'Soft', 'Hard'],
} as const satisfies Record<keyof TrichroTraits, readonly string[]>;

export const TRICHRO_VALUE_LABELS: Record<string, string> = Object.fromEntries(
  Object.values(TRAIT_VALUES)
    .flat()
    .map((value) => [value, value]),
);

export const EXPLORE_WEIGHTS: Record<keyof TrichroTraits, Record<string, number>> = {
  palette: {
    'B&W': 1,
    Generative: 4,
    Chalks: 2,
    'Morning Sun In A Dusty Room': 1,
    Beach: 1,
    'Beige Box': 1,
    Master: 1,
    'New York Autumn': 2,
    'The Coast': 2,
    Aged: 1,
    'Ink & Colour': 1,
    Oranges: 1,
    Henri: 1,
    'Rand-ey': 1,
    Olivetti: 1,
    Toddler: 1,
  },
  lineWork: { No: 8, Yes: 1 },
  baseScale: { Micro: 1, Tiny: 2, Small: 2, Medium: 4, Large: 2, Huge: 2 },
  genomeBase: { Simplify: 3, Illustrative: 4, Graphic: 5, 'Complex & Warped': 5 },
  packerBias: { Filtered: 3, Echo: 2, Destructured: 2, 'Sample & Hold': 2 },
  displacement: { Imperfect: 3, Fluids: 2, Advections: 2, 'No Limits': 2 },
  paletteRange: { Tiny: 1, 'Very High': 3, Full: 5 },
  shadingDepth: {
    Screenprint: 1,
    'Very Low': 1,
    Low: 2,
    Medium: 2,
    High: 2,
    'Very High': 3,
    Huge: 3,
  },
  directionality: {
    'Very Loose': 1,
    Loose: 2,
    Medium: 3,
    Tight: 3,
    'Very Tight': 2,
    'Almost Forced': 1,
    Forced: 1,
  },
  genPaletteBias: { 'N/A': 0, Calm: 3, Assertive: 2, Rich: 2, Toasty: 2, Chilled: 1 },
  allowedCurvature: { Rigid: 2, 'Single Axis': 3, Oroborous: 2 },
  colourUniformity: { None: 2, Medium: 3, High: 2 },
  colourIntersectionRange: { '1 to 1': 4, Shuffle: 1, Low: 1, Medium: 2, High: 2 },
  edgeMode: { Avoid: 5, Allow: 2, Seek: 1 },
  borderMode: { None: 2, Soft: 5, Hard: 1 },
};

export const EXPLORE_TRAIT_META: Record<keyof TrichroTraits, TraitSpec> = Object.fromEntries(
  TRICHRO_TRAIT_ORDER.map((key) => [
    key,
    {
      values: [...TRAIT_VALUES[key]],
      weightZero: Object.entries(EXPLORE_WEIGHTS[key])
        .filter(([, weight]) => weight === 0)
        .map(([value]) => value),
    },
  ]),
) as unknown as Record<keyof TrichroTraits, TraitSpec>;

const DEFAULT_TRAITS: TrichroTraits = {
  palette: 'Generative',
  lineWork: 'No',
  baseScale: 'Medium',
  genomeBase: 'Graphic',
  packerBias: 'Filtered',
  displacement: 'Fluids',
  paletteRange: 'Full',
  shadingDepth: 'High',
  directionality: 'Medium',
  genPaletteBias: 'Calm',
  allowedCurvature: 'Single Axis',
  colourUniformity: 'Medium',
  colourIntersectionRange: '1 to 1',
  edgeMode: 'Avoid',
  borderMode: 'Soft',
};

const ENTROPY_MODULUS = 2048;

function traitIndex<K extends keyof TrichroTraits>(key: K, value: string): number {
  const values = TRAIT_VALUES[key] as readonly string[];
  const index = values.indexOf(value);
  return index === -1 ? 0 : index;
}

function deriveOwnedSeed(seed: number, salt: number): number {
  return (Math.imul(seed ^ salt, 1664525) + 1013904223) >>> 0;
}

export function encodeSeed(traits: TrichroTraits, entropy: number): number {
  let encoded = 0;
  let multiplier = 1;
  for (const key of TRICHRO_TRAIT_ORDER) {
    encoded += traitIndex(key, traits[key]) * multiplier;
    multiplier *= TRAIT_VALUES[key].length;
  }
  encoded += (entropy % ENTROPY_MODULUS) * multiplier;
  return encoded;
}

export function decodeSeed(seed: number): ExploreTraitsState<TrichroTraits> {
  let cursor = Math.max(0, Math.floor(seed));
  const decoded = {} as TrichroTraits;
  for (const key of TRICHRO_TRAIT_ORDER) {
    const values = TRAIT_VALUES[key];
    decoded[key] = values[cursor % values.length] ?? values[0] ?? DEFAULT_TRAITS[key];
    cursor = Math.floor(cursor / values.length);
  }
  const entropy = cursor % ENTROPY_MODULUS;
  return normalizeTraits({
    ...decoded,
    entropy,
    version: 0,
  });
}

export function normalizeTraits(
  traits: ExploreTraitsState<TrichroTraits>,
): ExploreTraitsState<TrichroTraits> {
  const normalized = { ...traits };
  if (normalized.palette !== 'Generative') {
    normalized.genPaletteBias = 'N/A';
  } else if (normalized.genPaletteBias === 'N/A') {
    normalized.genPaletteBias = 'Calm';
  }
  return normalized;
}

function mapGenomeBase(value: string): TrichroSetupProfile {
  switch (value) {
    case 'Simplify':
      return 'simplify';
    case 'Illustrative':
      return 'illustrative';
    case 'Complex & Warped':
      return 'complexWarped';
    default:
      return 'graphic';
  }
}

function mapBaseScale(value: string): number {
  switch (value) {
    case 'Micro':
      return 33;
    case 'Tiny':
      return 40;
    case 'Small':
      return 51;
    case 'Large':
      return 108;
    case 'Huge':
      return 132;
    default:
      return 74;
  }
}

function mapPaletteRange(value: string): 40 | 70 | 100 {
  switch (value) {
    case 'Tiny':
      return 40;
    case 'Very High':
      return 70;
    default:
      return 100;
  }
}

function mapShadingDepth(value: string): number {
  switch (value) {
    case 'Screenprint':
      return 0.1;
    case 'Very Low':
      return 0.28;
    case 'Low':
      return 0.53;
    case 'Medium':
      return 0.6;
    case 'High':
      return 0.64;
    case 'Very High':
      return 0.68;
    case 'Huge':
      return 0.76;
    default:
      return 0.6;
  }
}

function mapDirectionality(
  value: string,
): Pick<
  TrichroParams['structure'],
  'forcedExtrusionDirection' | 'forcedStepDirection' | 'extrusionNoiseScale'
> {
  const diagonal: TrichroDirection = 'upRight';
  switch (value) {
    case 'Forced':
      return {
        forcedExtrusionDirection: diagonal,
        forcedStepDirection: diagonal,
        extrusionNoiseScale: 12,
      };
    case 'Almost Forced':
      return {
        forcedExtrusionDirection: diagonal,
        forcedStepDirection: diagonal,
        extrusionNoiseScale: 40,
      };
    case 'Very Tight':
      return {
        forcedExtrusionDirection: null,
        forcedStepDirection: null,
        extrusionNoiseScale: 60,
      };
    case 'Tight':
      return {
        forcedExtrusionDirection: null,
        forcedStepDirection: null,
        extrusionNoiseScale: 100,
      };
    case 'Loose':
      return {
        forcedExtrusionDirection: null,
        forcedStepDirection: null,
        extrusionNoiseScale: 420,
      };
    case 'Very Loose':
      return {
        forcedExtrusionDirection: null,
        forcedStepDirection: null,
        extrusionNoiseScale: 900,
      };
    default:
      return {
        forcedExtrusionDirection: null,
        forcedStepDirection: null,
        extrusionNoiseScale: 220,
      };
  }
}

function mapDisplacement(
  value: string,
): Pick<
  TrichroParams['displacement'],
  'enableWarpLayer' | 'uvWarpScale' | 'uvWarpStrength' | 'uvSpiralizeScale' | 'uvSpiralizeStrength'
> {
  switch (value) {
    case 'Imperfect':
      return {
        enableWarpLayer: false,
        uvWarpScale: 2.2,
        uvWarpStrength: 0.6,
        uvSpiralizeScale: 1,
        uvSpiralizeStrength: 0.4,
      };
    case 'Advections':
      return {
        enableWarpLayer: true,
        uvWarpScale: 3.1,
        uvWarpStrength: 1,
        uvSpiralizeScale: 1,
        uvSpiralizeStrength: 0.9,
      };
    case 'No Limits':
      return {
        enableWarpLayer: true,
        uvWarpScale: 3.8,
        uvWarpStrength: 1.2,
        uvSpiralizeScale: 1.15,
        uvSpiralizeStrength: 1.1,
      };
    default:
      return {
        enableWarpLayer: true,
        uvWarpScale: 2.6,
        uvWarpStrength: 0.8,
        uvSpiralizeScale: 1,
        uvSpiralizeStrength: 0.6,
      };
  }
}

function mapAllowedCurvature(
  value: string,
): Pick<
  TrichroParams['displacement'],
  | 'enableWaveWarpX'
  | 'enableWaveWarpY'
  | 'enableWaveOffAxisX'
  | 'enableWaveOffAxisY'
  | 'enableUvSpiralize'
> {
  switch (value) {
    case 'Rigid':
      return {
        enableWaveWarpX: false,
        enableWaveWarpY: false,
        enableWaveOffAxisX: false,
        enableWaveOffAxisY: false,
        enableUvSpiralize: false,
      };
    case 'Oroborous':
      return {
        enableWaveWarpX: true,
        enableWaveWarpY: true,
        enableWaveOffAxisX: true,
        enableWaveOffAxisY: true,
        enableUvSpiralize: true,
      };
    default:
      return {
        enableWaveWarpX: false,
        enableWaveWarpY: true,
        enableWaveOffAxisX: false,
        enableWaveOffAxisY: false,
        enableUvSpiralize: false,
      };
  }
}

function mapPackerBias(
  value: string,
): Pick<
  TrichroParams['structure'],
  | 'echoCopyChance'
  | 'maxEchoCopies'
  | 'polygonPruneChance'
  | 'groupSkipChance'
  | 'enableGridReplication'
> {
  switch (value) {
    case 'Echo':
      return {
        echoCopyChance: 90,
        maxEchoCopies: 3,
        polygonPruneChance: 20,
        groupSkipChance: 0,
        enableGridReplication: false,
      };
    case 'Destructured':
      return {
        echoCopyChance: 10,
        maxEchoCopies: 1,
        polygonPruneChance: 60,
        groupSkipChance: 10,
        enableGridReplication: false,
      };
    case 'Sample & Hold':
      return {
        echoCopyChance: 0,
        maxEchoCopies: 1,
        polygonPruneChance: 40,
        groupSkipChance: 0,
        enableGridReplication: true,
      };
    default:
      return {
        echoCopyChance: 10,
        maxEchoCopies: 2,
        polygonPruneChance: 30,
        groupSkipChance: 0,
        enableGridReplication: false,
      };
  }
}

function mapColourUniformity(
  value: string,
): Pick<
  TrichroParams['palette'],
  | 'singlePaletteMode'
  | 'paletteFieldTension'
  | 'paletteDivisionsX'
  | 'paletteDivisionsY'
  | 'separatePaletteVariants'
  | 'paletteLightnessJitter'
> {
  switch (value) {
    case 'None':
      return {
        singlePaletteMode: true,
        paletteFieldTension: 50,
        paletteDivisionsX: 0,
        paletteDivisionsY: 0,
        separatePaletteVariants: false,
        paletteLightnessJitter: 0,
      };
    case 'High':
      return {
        singlePaletteMode: false,
        paletteFieldTension: 180,
        paletteDivisionsX: 1,
        paletteDivisionsY: 0,
        separatePaletteVariants: false,
        paletteLightnessJitter: 0.08,
      };
    default:
      return {
        singlePaletteMode: false,
        paletteFieldTension: 100,
        paletteDivisionsX: 2,
        paletteDivisionsY: 1,
        separatePaletteVariants: true,
        paletteLightnessJitter: 0.15,
      };
  }
}

function mapColourIntersectionRange(value: string): {
  palette: Pick<TrichroParams['palette'], 'paletteVariantPercentAlt'>;
  overlay: Pick<TrichroParams['overlay'], 'enablePaletteSwapWarp'>;
} {
  switch (value) {
    case 'Shuffle':
      return {
        palette: { paletteVariantPercentAlt: 70 },
        overlay: { enablePaletteSwapWarp: true },
      };
    case 'Low':
      return {
        palette: { paletteVariantPercentAlt: 40 },
        overlay: { enablePaletteSwapWarp: false },
      };
    case 'Medium':
      return {
        palette: { paletteVariantPercentAlt: 70 },
        overlay: { enablePaletteSwapWarp: false },
      };
    case 'High':
      return {
        palette: { paletteVariantPercentAlt: 100 },
        overlay: { enablePaletteSwapWarp: true },
      };
    default:
      return {
        palette: { paletteVariantPercentAlt: 100 },
        overlay: { enablePaletteSwapWarp: false },
      };
  }
}

function mapEdgeMode(
  value: string,
  cellWidthPx: number,
  profileFrameThresholdPx: number,
): Pick<TrichroParams['structure'], 'rejectNearFrame' | 'frameThresholdPx' | 'groupSkipChance'> {
  switch (value) {
    case 'Allow':
      return { rejectNearFrame: false, frameThresholdPx: 0, groupSkipChance: 0 };
    case 'Seek':
      return { rejectNearFrame: true, frameThresholdPx: -10 * cellWidthPx, groupSkipChance: 10 };
    default: // 'Avoid'
      return {
        rejectNearFrame: true,
        frameThresholdPx: profileFrameThresholdPx,
        groupSkipChance: 0,
      };
  }
}

function mapBorderMode(value: string): Pick<TrichroParams['structure'], 'frameThresholdWarp'> {
  switch (value) {
    case 'None':
      return { frameThresholdWarp: 0 };
    case 'Hard':
      return { frameThresholdWarp: 4 };
    default: // 'Soft'
      return { frameThresholdWarp: 1 };
  }
}

// Applies the original algorithm's per-profile parameter ranges to `params`.
// Called after gridCellSize is set, before individual trait overrides.
// Each profile branch consumes PRNG draws in a fixed order — draws are always
// consumed even when the result is unused, to keep seeds stable.
function applyProfileDefaults(
  params: SerializedTrichroParams,
  profile: TrichroSetupProfile,
  rng: DualHashRandom,
): void {
  const cellSize = params.structure.gridCellSize;
  const gridColumns = Math.floor(TRICHRO_DESIGN_WIDTH / cellSize);
  const cellWidthPx = TRICHRO_DESIGN_WIDTH / gridColumns;
  const gridRows = Math.floor(TRICHRO_DESIGN_HEIGHT / cellSize);

  switch (profile) {
    case 'simplify': {
      // structure
      params.structure.maxShapeWidthCells = 2;
      params.structure.maxShapeHeightCells = rng.int(3, cellSize <= 35 ? 6 : 4);
      params.structure.maxStepCount = rng.int(2, cellSize <= 35 ? 4 : 2);
      params.structure.extrusionNoiseScale = rng.int(1, 40);
      params.structure.extrusionLengthWeights = [
        [1, 0],
        [0.25, 0.5],
        [1, 1],
      ];
      params.structure.allowFractionalExtrusions = false;
      params.structure.polygonPruneChance = 30;
      params.structure.maxEchoCopies = rng.int(2, 4);
      params.structure.rejectNearFrame = true;
      params.structure.frameThresholdPx = cellWidthPx;
      params.structure.frameThresholdWarp = 0;
      params.structure.applyDetailPass = true;
      params.structure.detailNoiseThreshold = rng.num(0.1, 0.17);
      params.structure.detailNoiseScale = rng.num(0.7, 1.5);
      // displacement
      params.displacement.enableWarpLayer = rng.bool(cellSize <= 80 && cellSize >= 35 ? 20 : 5);
      params.displacement.uvWarpScale = rng.num(2, 4);
      params.displacement.uvWarpStrength = rng.num(0.8, 1.2);
      params.displacement.enableUvSpiralize = false;
      params.displacement.waveWarpDivisor = rng.weightedChoice([2, 1], [1, 2]);
      const waveMultA = rng.choice([0.5, 1] as const);
      params.displacement.waveWarpYMultiplier = waveMultA;
      params.displacement.waveWarpXMultiplier = waveMultA;
      params.displacement.enableWaveNoiseMap = rng.bool(30);
      params.displacement.enableWaveWarpY = rng.bool(80);
      // overlay
      params.overlay.gridBleedThroughChance = 30;
      params.overlay.gridLineWeight = rng.num(0.8, 1.0);
      // palette
      params.palette.paletteFieldTension = rng.int(10, 180);
      params.palette.centroidPaletteChance = rng.choice([0, 50, 70, 80] as const);
      params.palette.separatePaletteVariants = false;
      params.palette.paletteDivisionsX = rng.int(0, cellSize <= 35 ? 8 : 2);
      params.palette.paletteDivisionsY = rng.int(0, cellSize <= 35 ? 8 : 2);
      // line
      params.line.shadingStrength = rng.num(0.1, 0.5);
      break;
    }

    case 'illustrative': {
      // structure — mutual constraint: height >= 4 forces width = 1, width >= 4 forces height = 1
      let maxShapeWidthCells = rng.int(1, cellSize <= 35 ? 12 : 5);
      let maxShapeHeightCells = rng.int(1, cellSize <= 35 ? 12 : 6);
      if (maxShapeHeightCells >= 4) maxShapeWidthCells = 1;
      else if (maxShapeWidthCells >= 4) maxShapeHeightCells = 1;
      params.structure.maxShapeWidthCells = maxShapeWidthCells;
      params.structure.maxShapeHeightCells = maxShapeHeightCells;
      params.structure.maxStepCount = rng.int(2, 5);
      params.structure.extrusionNoiseScale = rng.int(1, 1000);
      // extrusionLengthWeights[0][0]: always consume both draws regardless of branch
      const w0Bool = rng.bool(10);
      const w0Int = rng.int(0, 1);
      params.structure.extrusionLengthWeights = [
        [w0Bool ? 2 : w0Int, 0],
        [1, 0.5],
        [2, 1],
        [1, 1.5],
        [rng.choice([1, 0, 0.5] as const), 2],
      ];
      params.structure.allowFractionalExtrusions = false;
      params.structure.boxShapeWeight = 1;
      params.structure.cutCornerShapeWeight = 1;
      params.structure.groupSkipChance = 10;
      params.structure.enableGridReplication = rng.bool(20);
      params.structure.rejectNearFrame = true;
      params.structure.frameThresholdPx = -10 * cellWidthPx;
      params.structure.targetFillPercent = 99;
      params.structure.echoCopyChance = rng.int(0, 10);
      params.structure.maxEchoCopies = rng.int(1, 4);
      params.structure.polygonPruneChance = rng.int(20, 70);
      params.structure.replicationTileSize = [
        rng.int(Math.floor(gridColumns / 4), Math.floor(gridColumns / 2)),
        rng.int(Math.floor(gridRows / 4), Math.floor(gridRows / 2)),
      ];
      params.structure.applyDetailPass = true;
      params.structure.detailNoiseThreshold = rng.num(0.05, 0.16);
      params.structure.detailNoiseScale = rng.num(0.7, 1.0);
      params.structure.widthNoiseScale = rng.int(600, 1200);
      params.structure.heightNoiseScale = rng.int(3, 12);
      // displacement
      params.displacement.enableWarpLayer = rng.bool(15);
      params.displacement.uvWarpScale = rng.num(1.8, 4);
      params.displacement.uvWarpStrength = rng.num(0.3, 2);
      // enableUvSpiralize: always consume draw even when enableWarpLayer short-circuits
      const uvSpiralizeBDraw = rng.bool(20);
      params.displacement.enableUvSpiralize =
        !params.displacement.enableWarpLayer && uvSpiralizeBDraw;
      const uvStrBBool = rng.bool(5);
      params.displacement.uvSpiralizeStrength = uvStrBBool ? rng.num(1.2, 1.6) : rng.num(0.6, 1.1);
      // uvSpiralizeScale: always consume draw even when cellSize > 90 skips it
      const uvScaleBDraw = rng.num(0.7, 1.1);
      params.displacement.uvSpiralizeScale = cellSize > 90 ? 0.7 : uvScaleBDraw;
      params.displacement.enableWaveNoiseMap = rng.bool(50);
      params.displacement.enableWaveWarpY = rng.bool(80);
      // enableWaveWarpX: always consume draw even when enableWaveWarpY short-circuits
      const waveWarpXBDraw = rng.bool(60);
      params.displacement.enableWaveWarpX = params.displacement.enableWaveWarpY && waveWarpXBDraw;
      params.displacement.waveWarpDivisor = rng.bool(50) ? 2 : 1;
      // overlay
      params.overlay.drawGrid = rng.bool(70);
      params.overlay.gridBleedThroughChance = rng.int(0, 15);
      params.overlay.gridLineWeight = rng.num(0.9, 1.0);
      params.overlay.enablePaletteSwapWarp = rng.bool(50);
      params.overlay.paletteSwapWarpScale = rng.num(0.01, 0.04);
      params.overlay.paletteSwapArmWidth = rng.num(0, 0.4);
      params.overlay.paletteSwapNoiseOffset = rng.num(0, 0.01);
      // palette
      params.palette.singlePaletteMode = rng.bool(35);
      params.palette.paletteFieldTension = rng.choice([10, 50, 100] as const);
      params.palette.centroidPaletteChance = rng.choice([0, 40, 65, 80] as const);
      params.palette.separatePaletteVariants = rng.bool(cellSize > 100 ? 30 : 60);
      params.palette.paletteDivisionsX = rng.weightedChoice([2, 0], [1, 3]);
      params.palette.paletteDivisionsY = rng.weightedChoice([2, 0], [1, 3]);
      // line
      params.line.shadingStrength = rng.num(0.5, 0.8);
      break;
    }

    case 'graphic': {
      // t drives both shape size and spiralize behavior — reused across multiple fields
      const t = rng.bool(35);
      // structure
      params.structure.maxShapeWidthCells = t ? 2 : 3;
      params.structure.maxShapeHeightCells = cellSize > 90 ? 6 : 8;
      params.structure.maxStepCount = cellSize > 120 ? 3 : 4;
      params.structure.extrusionNoiseScale = rng.bool(30) ? rng.int(1, 100) : rng.int(1000, 2000);
      // extrusionLengthWeights: always consume conditional draws for w4, w5
      const w3C = rng.bool(90) && !t ? 0 : 1;
      const w4Draw = rng.bool(50);
      const w5Draw = rng.bool(50);
      params.structure.extrusionLengthWeights = [
        [2, 0],
        [4, 1],
        [4, 2],
        [w3C, 3],
        [cellSize < 60 ? (w4Draw ? 1 : 0) : 0, 4],
        [cellSize < 60 ? (w5Draw ? 1 : 0) : 0, 5],
      ];
      params.structure.echoCopyChance = rng.int(90, 100);
      params.structure.polygonPruneChance = 70;
      params.structure.enableGridReplication = rng.bool(20);
      params.structure.replicationTileSize = [
        rng.int(Math.floor(gridColumns / 3), Math.floor(gridColumns / 2)),
        rng.int(Math.floor(gridRows / 6), Math.floor(gridRows / 2)),
      ];
      params.structure.applyDetailPass = true;
      params.structure.detailNoiseThreshold = cellSize > 120 ? 0 : cellSize > 90 ? 0.01 : 0.1;
      params.structure.detailNoiseScale = rng.num(0.7, 1.0);
      // displacement
      params.displacement.enableUvSpiralize = rng.bool(t ? 55 : 40);
      params.displacement.uvSpiralizeScale = t ? rng.num(1.0, 1.6) : rng.num(0.7, 1.1);
      // uvSpiralizeStrength: always consume bool + num even when t short-circuits
      const spiralStrCBool = rng.bool(5);
      const spiralStrCNum = spiralStrCBool ? rng.num(1.2, 2.7) : rng.num(0.3, 1.0);
      params.displacement.uvSpiralizeStrength = t ? 0.3 : spiralStrCNum;
      params.displacement.enableWarpLayer = rng.bool(30);
      params.displacement.uvWarpScale = cellSize < 90 ? rng.num(2, 3.2) : rng.num(3, 5);
      params.displacement.uvWarpStrength = rng.num(0.4, 1.1);
      params.displacement.enableWaveNoiseMap = rng.bool(50);
      params.displacement.enableWaveWarpY = rng.bool(85);
      params.displacement.enableWaveWarpX = rng.bool(60);
      // overlay
      params.overlay.gridBleedThroughChance = 20;
      params.overlay.gridLineWeight = rng.num(0.8, 1.1);
      params.overlay.enablePaletteSwapWarp = rng.bool(30);
      params.overlay.paletteSwapWarpScale = rng.num(0.01, 0.015);
      params.overlay.paletteSwapArmWidth = rng.num(0, 0.4);
      params.overlay.paletteSwapNoiseOffset = rng.num(0, 0.001);
      // palette
      params.palette.singlePaletteMode = rng.bool(t ? 50 : 30);
      params.palette.paletteFieldTension = rng.choice([10, 50, 100, 200] as const);
      params.palette.centroidPaletteChance =
        cellSize > 100
          ? rng.choice([10, 30, 50, 60] as const)
          : rng.choice([10, 50, 70, 80] as const);
      params.palette.separatePaletteVariants = rng.bool(50);
      params.palette.paletteDivisionsX = rng.weightedChoice([2, 0], [1, 3]);
      params.palette.paletteDivisionsY = rng.weightedChoice([2, 0], [1, 3]);
      // line
      const shadingCBool = rng.bool(70);
      params.line.shadingStrength = shadingCBool ? rng.num(0.6, 0.75) : rng.num(0.3, 0.6);
      break;
    }

    case 'complexWarped': {
      // structure — mutual constraint: height >= 3 forces width = 1
      const maxShapeHeightCellsD = rng.int(2, cellSize <= 35 ? 6 : 3);
      let maxShapeWidthCellsD = rng.int(2, 3);
      if (maxShapeHeightCellsD >= 3) maxShapeWidthCellsD = 1;
      params.structure.maxShapeHeightCells = maxShapeHeightCellsD;
      params.structure.maxShapeWidthCells = maxShapeWidthCellsD;
      params.structure.maxStepCount = rng.int(3, 5);
      params.structure.extrusionNoiseScale = rng.int(1, 80);
      params.structure.widthNoiseScale = rng.num(150, 250);
      params.structure.heightNoiseScale = rng.num(120, 220);
      params.structure.rejectNearFrame = true;
      // frameThresholdPx: always consume draw even when cellSize <= 38 skips it
      const frameThreshDDraw = rng.num(1.1, 1.6);
      params.structure.frameThresholdPx =
        cellSize <= 38 ? 1.8 * cellWidthPx : cellWidthPx * frameThreshDDraw;
      params.structure.frameThresholdWarp = cellSize > 50 ? 1 : 4;
      params.structure.applyDetailPass = true;
      params.structure.detailNoiseThreshold =
        cellSize <= 50 ? rng.num(0.2, 0.23) : rng.num(0.16, 0.18);
      params.structure.detailNoiseScale = Math.max(0.001, (80 - cellSize) * rng.num(1, 1.15));
      params.structure.echoCopyChance = rng.choice([0, 30, 80] as const);
      params.structure.maxEchoCopies = rng.int(2, 5);
      // displacement
      params.displacement.enableWarpLayer = rng.bool(65);
      params.displacement.enableUvSpiralize = rng.bool(
        params.displacement.enableWarpLayer ? 80 : 60,
      );
      params.displacement.uvSpiralizeScale = cellSize < 36 ? rng.num(0.8, 1.1) : rng.num(0.6, 1.0);
      params.displacement.uvSpiralizeStrength = rng.num(0.3, 0.8);
      params.displacement.uvSpiralMapScale =
        cellSize < 36 ? TRICHRO_DESIGN_WIDTH / 4 : TRICHRO_DESIGN_WIDTH / 8;
      // uvWarpScale: always consume all 3 draws
      const warpDBase = rng.num(1.65, 1.8);
      const warpDBool = rng.bool(25);
      const warpDExtra = rng.num(0.9, 1.1);
      params.displacement.uvWarpScale = warpDBase * (warpDBool ? 1.5 : warpDExtra);
      params.displacement.uvWarpStrength = 1;
      const hasWarpEffect =
        params.displacement.enableWarpLayer || params.displacement.enableUvSpiralize;
      params.displacement.enableWaveWarpY = rng.bool(hasWarpEffect ? 90 : 40);
      // enableWaveWarpX: always consume draw even when enableWaveWarpY short-circuits
      const waveWarpXDDraw = rng.bool(40);
      params.displacement.enableWaveWarpX = params.displacement.enableWaveWarpY && waveWarpXDDraw;
      params.displacement.enableWaveNoiseMap = rng.bool(50);
      // enableGridReplication: always consume draw even when hasWarpEffect short-circuits
      const gridReplDDraw = rng.bool(20);
      params.structure.enableGridReplication = hasWarpEffect && gridReplDDraw;
      params.structure.polygonPruneChance = hasWarpEffect ? 20 : 50;
      // overlay
      params.overlay.gridBleedThroughChance = 30;
      params.overlay.gridLineWeight = rng.num(0.7, 1.0);
      params.overlay.enablePaletteSwapWarp = rng.bool(50);
      params.overlay.paletteSwapWarpScale = rng.num(0.01, 0.1);
      params.overlay.paletteSwapArmWidth = rng.num(0, 0.8);
      params.overlay.paletteSwapNoiseOffset = rng.num(0, 0.001);
      // palette
      params.palette.paletteFieldTension = rng.choice([10, 50, 100] as const);
      params.palette.centroidPaletteChance = rng.choice([0, 50, 70, 80] as const);
      params.palette.separatePaletteVariants = rng.bool(70);
      params.palette.paletteDivisionsX = rng.int(0, cellSize <= 35 ? 8 : 4);
      params.palette.paletteDivisionsY = rng.int(0, cellSize <= 35 ? 8 : 4);
      // line
      const shadingDBool = rng.bool(80);
      params.line.shadingStrength = shadingDBool ? rng.num(0.65, 0.8) : rng.num(0.2, 0.65);
      break;
    }
  }
}

export function traitsToParams(
  traits: TrichroTraits & { entropy: number },
): Partial<TrichroParams> {
  const normalizedTraits = normalizeTraits({ ...traits, version: 0 });
  const exploreSeed = encodeSeed(normalizedTraits, normalizedTraits.entropy);
  const params = createDefaultTrichroDomains(deriveOwnedSeed(exploreSeed, 0x13579));
  params.exploreSeed = exploreSeed;

  params.structure.seed = deriveOwnedSeed(exploreSeed, 0x1001);
  params.palette.seed = deriveOwnedSeed(exploreSeed, 0x1002);
  params.line.seed = deriveOwnedSeed(exploreSeed, 0x1003);
  params.displacement.seed = deriveOwnedSeed(exploreSeed, 0x1004);
  params.overlay.seed = deriveOwnedSeed(exploreSeed, 0x1005);

  // Set gridCellSize before profile defaults — profiles read it to derive ranges
  params.structure.gridCellSize = mapBaseScale(normalizedTraits.baseScale);
  params.structure.setupProfile = mapGenomeBase(normalizedTraits.genomeBase);

  // Profile-aware defaults: fills ~25 structural/displacement/overlay/palette params
  const profileRng = DualHashRandom.fromSeed(deriveOwnedSeed(exploreSeed, 0x2001));
  applyProfileDefaults(params, params.structure.setupProfile, profileRng);

  // Trait overrides — each Object.assign overwrites the profile-derived values for
  // the specific fields that trait controls; profile values remain for everything else
  params.palette.paletteVariantPercentBase = mapPaletteRange(normalizedTraits.paletteRange);
  params.palette.paletteVariantPercentAlt = params.palette.paletteVariantPercentBase;
  params.line.shadingStrength = mapShadingDepth(normalizedTraits.shadingDepth);

  if (normalizedTraits.palette === 'B&W') {
    params.palette.paletteMode = 'bw';
  } else if (normalizedTraits.palette === 'Generative') {
    params.palette.paletteMode = 'generative';
  } else {
    params.palette.paletteMode = 'authored';
    params.palette.activePaletteName = normalizedTraits.palette;
  }

  if (normalizedTraits.genPaletteBias !== 'N/A') {
    const preferredPalette =
      normalizedTraits.genPaletteBias === 'Calm'
        ? 'Chalks'
        : normalizedTraits.genPaletteBias === 'Assertive'
          ? 'Beige Box'
          : normalizedTraits.genPaletteBias === 'Rich'
            ? 'Master'
            : normalizedTraits.genPaletteBias === 'Toasty'
              ? 'Aged'
              : 'Henri';
    params.palette.activePaletteName = preferredPalette;
  }

  params.line.strokeBorder = normalizedTraits.lineWork === 'Yes';
  params.line.lineThickness = normalizedTraits.lineWork === 'Yes' ? 1.1 : 0;
  params.line.lineContrast = normalizedTraits.lineWork === 'Yes' ? 0.5 : 0;
  params.line.outlineChance = normalizedTraits.lineWork === 'Yes' ? 100 : 0;

  Object.assign(params.structure, mapDirectionality(normalizedTraits.directionality));
  Object.assign(params.displacement, mapDisplacement(normalizedTraits.displacement));
  Object.assign(params.displacement, mapAllowedCurvature(normalizedTraits.allowedCurvature));
  Object.assign(params.structure, mapPackerBias(normalizedTraits.packerBias));
  Object.assign(params.palette, mapColourUniformity(normalizedTraits.colourUniformity));
  const colourIntersection = mapColourIntersectionRange(normalizedTraits.colourIntersectionRange);
  Object.assign(params.palette, colourIntersection.palette);
  Object.assign(params.overlay, colourIntersection.overlay);

  // Edge/border mode — final say on frame behavior, applied after all other trait mappings
  const gridColumns = Math.floor(TRICHRO_DESIGN_WIDTH / params.structure.gridCellSize);
  const cellWidthPx = TRICHRO_DESIGN_WIDTH / gridColumns;
  Object.assign(
    params.structure,
    mapEdgeMode(normalizedTraits.edgeMode, cellWidthPx, params.structure.frameThresholdPx),
  );
  Object.assign(params.structure, mapBorderMode(normalizedTraits.borderMode));

  // Screenprint cross-cutting override
  if (normalizedTraits.shadingDepth === 'Screenprint') {
    params.palette.singlePaletteMode = true;
    params.palette.paletteLightnessJitter = 0;
    params.line.shadingStrength = 0.1;
  }

  return params;
}

export function randomTraits(
  lockedTraits: Set<string>,
  currentTraits: TrichroTraits,
): TrichroTraits {
  const result = { ...currentTraits };
  for (const key of TRICHRO_TRAIT_ORDER) {
    if (lockedTraits.has(key)) continue;
    const pool: string[] = [];
    for (const value of TRAIT_VALUES[key]) {
      const weight = EXPLORE_WEIGHTS[key][value] ?? 0;
      for (let index = 0; index < weight; index++) pool.push(value);
    }
    if (pool.length === 0) continue;
    result[key] = pool[Math.floor(Math.random() * pool.length)] ?? result[key];
  }
  const normalized = normalizeTraits({
    ...result,
    entropy: 0,
    version: 0,
  });
  return {
    palette: normalized.palette,
    lineWork: normalized.lineWork,
    baseScale: normalized.baseScale,
    genomeBase: normalized.genomeBase,
    packerBias: normalized.packerBias,
    displacement: normalized.displacement,
    paletteRange: normalized.paletteRange,
    shadingDepth: normalized.shadingDepth,
    directionality: normalized.directionality,
    genPaletteBias: normalized.genPaletteBias,
    allowedCurvature: normalized.allowedCurvature,
    colourUniformity: normalized.colourUniformity,
    colourIntersectionRange: normalized.colourIntersectionRange,
    edgeMode: normalized.edgeMode,
    borderMode: normalized.borderMode,
  };
}

export const trichroExploreSpec: ExploreSpec<TrichroParams, TrichroTraits> = {
  encodeSeed,
  decodeSeed,
  traitsToParams,
  weights: EXPLORE_WEIGHTS,
  traitMeta: EXPLORE_TRAIT_META,
  randomTraits,
  normalizeTraits,
};
