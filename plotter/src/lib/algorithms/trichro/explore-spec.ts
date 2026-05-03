import type { ExploreSpec, ExploreTraitsState, TraitSpec } from '$algorithms/types.ts';
import { createRandomRoot, deriveOwnedSeeds, type RandomStream } from '$lib/random';
import { TRICHRO_DESIGN_HEIGHT, TRICHRO_DESIGN_WIDTH } from './scene.ts';
import { TRICHRO_RANDOM_SEED_LABELS, TRICHRO_RANDOM_STREAMS } from './random-streams.ts';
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
const TRAIT_CARDINALITY = TRICHRO_TRAIT_ORDER.reduce(
  (product, key) => product * TRAIT_VALUES[key].length,
  1,
);

function traitIndex<K extends keyof TrichroTraits>(key: K, value: string): number {
  const values = TRAIT_VALUES[key] as readonly string[];
  const index = values.indexOf(value);
  return index === -1 ? 0 : index;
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

export function replaceEntropy(seed: number, entropy: number): number {
  const traitPart = Math.max(0, Math.floor(seed)) % TRAIT_CARDINALITY;
  return traitPart + (Math.max(0, Math.floor(entropy)) % ENTROPY_MODULUS) * TRAIT_CARDINALITY;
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
  'enableWarp' | 'warpScale' | 'warpStrength' | 'spiralizeScale' | 'spiralizeStrength'
> {
  switch (value) {
    case 'Imperfect':
      return {
        enableWarp: false,
        warpScale: 2.2,
        warpStrength: 0.6,
        spiralizeScale: 1,
        spiralizeStrength: 0.4,
      };
    case 'Advections':
      return {
        enableWarp: true,
        warpScale: 3.1,
        warpStrength: 1,
        spiralizeScale: 1,
        spiralizeStrength: 0.9,
      };
    case 'No Limits':
      return {
        enableWarp: true,
        warpScale: 3.8,
        warpStrength: 1.2,
        spiralizeScale: 1.15,
        spiralizeStrength: 1.1,
      };
    default:
      return {
        enableWarp: true,
        warpScale: 2.6,
        warpStrength: 0.8,
        spiralizeScale: 1,
        spiralizeStrength: 0.6,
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
  | 'enableSpiralize'
> {
  switch (value) {
    case 'Rigid':
      return {
        enableWaveWarpX: false,
        enableWaveWarpY: false,
        enableWaveOffAxisX: false,
        enableWaveOffAxisY: false,
        enableSpiralize: false,
      };
    case 'Oroborous':
      return {
        enableWaveWarpX: true,
        enableWaveWarpY: true,
        enableWaveOffAxisX: true,
        enableWaveOffAxisY: true,
        enableSpiralize: true,
      };
    default:
      return {
        enableWaveWarpX: false,
        enableWaveWarpY: true,
        enableWaveOffAxisX: false,
        enableWaveOffAxisY: false,
        enableSpiralize: false,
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

function mapColourUniformity(value: string): {
  palette: Pick<TrichroParams['palette'], 'singlePaletteMode' | 'fieldTension' | 'divisionsX' | 'divisionsY' | 'lightnessJitter'>;
  structure: Pick<TrichroParams['structure'], 'separatePaletteVariants'>;
} {
  switch (value) {
    case 'None':
      return {
        palette: {
          singlePaletteMode: true,
          fieldTension: 50,
          divisionsX: 0,
          divisionsY: 0,
          lightnessJitter: 0,
        },
        structure: { separatePaletteVariants: false },
      };
    case 'High':
      return {
        palette: {
          singlePaletteMode: false,
          fieldTension: 180,
          divisionsX: 1,
          divisionsY: 0,
          lightnessJitter: 0.08,
        },
        structure: { separatePaletteVariants: false },
      };
    default:
      return {
        palette: {
          singlePaletteMode: false,
          fieldTension: 100,
          divisionsX: 2,
          divisionsY: 1,
          lightnessJitter: 0.15,
        },
        structure: { separatePaletteVariants: true },
      };
  }
}

function mapColourIntersectionRange(value: string): {
  palette: Pick<TrichroParams['palette'], 'variantRangeAlt'>;
  displacement: Pick<TrichroParams['displacement'], 'enablePaletteSwap'>;
} {
  switch (value) {
    case 'Shuffle':
      return {
        palette: { variantRangeAlt: 70 },
        displacement: { enablePaletteSwap: true },
      };
    case 'Low':
      return {
        palette: { variantRangeAlt: 40 },
        displacement: { enablePaletteSwap: false },
      };
    case 'Medium':
      return {
        palette: { variantRangeAlt: 70 },
        displacement: { enablePaletteSwap: false },
      };
    case 'High':
      return {
        palette: { variantRangeAlt: 100 },
        displacement: { enablePaletteSwap: true },
      };
    default:
      return {
        palette: { variantRangeAlt: 100 },
        displacement: { enablePaletteSwap: false },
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
  rng: RandomStream,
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
      params.structure.detailNoiseThreshold = rng.float(0.1, 0.17);
      params.structure.detailNoiseScale = rng.float(0.7, 1.5);
      // displacement
      params.displacement.enableWarp = rng.percent(cellSize <= 80 && cellSize >= 35 ? 20 : 5);
      params.displacement.warpScale = rng.float(2, 4);
      params.displacement.warpStrength = rng.float(0.8, 1.2);
      params.displacement.enableSpiralize = false;
      params.displacement.waveWarpDivisor = rng.weighted([{ weight: 2, value: 1 }, { weight: 1, value: 2 }]);
      const waveMultA = rng.choice([0.5, 1] as const);
      params.displacement.waveWarpYMultiplier = waveMultA;
      params.displacement.waveWarpXMultiplier = waveMultA;
      params.displacement.enableWaveNoiseMap = rng.percent(30);
      params.displacement.enableWaveWarpY = rng.percent(80);
      // overlay
      params.overlay.gridBleedThroughChance = 30;
      params.overlay.gridLineWeight = rng.float(0.8, 1.0);
      // palette
      params.palette.fieldTension = rng.int(10, 180);
      params.structure.centroidChance = rng.choice([0, 50, 70, 80] as const);
      params.structure.separatePaletteVariants = false;
      params.palette.divisionsX = rng.int(0, cellSize <= 35 ? 8 : 2);
      params.palette.divisionsY = rng.int(0, cellSize <= 35 ? 8 : 2);
      // line
      params.line.shadingStrength = rng.float(0.1, 0.5);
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
      const w0Bool = rng.percent(10);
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
      params.structure.enableGridReplication = rng.percent(20);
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
      params.structure.detailNoiseThreshold = rng.float(0.05, 0.16);
      params.structure.detailNoiseScale = rng.float(0.7, 1.0);
      params.structure.widthNoiseScale = rng.int(600, 1200);
      params.structure.heightNoiseScale = rng.int(3, 12);
      // displacement
      params.displacement.enableWarp = rng.percent(15);
      params.displacement.warpScale = rng.float(1.8, 4);
      params.displacement.warpStrength = rng.float(0.3, 2);
      // enableSpiralize: always consume draw even when enableWarp short-circuits
      const uvSpiralizeBDraw = rng.percent(20);
      params.displacement.enableSpiralize =
        !params.displacement.enableWarp && uvSpiralizeBDraw;
      const uvStrBBool = rng.percent(5);
      params.displacement.spiralizeStrength = uvStrBBool ? rng.float(1.2, 1.6) : rng.float(0.6, 1.1);
      // spiralizeScale: always consume draw even when cellSize > 90 skips it
      const uvScaleBDraw = rng.float(0.7, 1.1);
      params.displacement.spiralizeScale = cellSize > 90 ? 0.7 : uvScaleBDraw;
      params.displacement.enableWaveNoiseMap = rng.percent(50);
      params.displacement.enableWaveWarpY = rng.percent(80);
      // enableWaveWarpX: always consume draw even when enableWaveWarpY short-circuits
      const waveWarpXBDraw = rng.percent(60);
      params.displacement.enableWaveWarpX = params.displacement.enableWaveWarpY && waveWarpXBDraw;
      params.displacement.waveWarpDivisor = rng.percent(50) ? 2 : 1;
      // overlay
      params.overlay.drawGrid = rng.percent(70);
      params.overlay.gridBleedThroughChance = rng.int(0, 15);
      params.overlay.gridLineWeight = rng.float(0.9, 1.0);
      params.displacement.enablePaletteSwap = rng.percent(50);
      params.displacement.paletteSwapScale = rng.float(0.01, 0.04);
      params.displacement.paletteSwapWidth = rng.float(0, 0.4);
      params.displacement.paletteSwapOffset = rng.float(0, 0.01);
      // palette
      params.palette.singlePaletteMode = rng.percent(35);
      params.palette.fieldTension = rng.choice([10, 50, 100] as const);
      params.structure.centroidChance = rng.choice([0, 40, 65, 80] as const);
      params.structure.separatePaletteVariants = rng.percent(cellSize > 100 ? 30 : 60);
      params.palette.divisionsX = rng.weighted([{ weight: 2, value: 0 }, { weight: 1, value: 3 }]);
      params.palette.divisionsY = rng.weighted([{ weight: 2, value: 0 }, { weight: 1, value: 3 }]);
      // line
      params.line.shadingStrength = rng.float(0.5, 0.8);
      break;
    }

    case 'graphic': {
      // t drives both shape size and spiralize behavior — reused across multiple fields
      const t = rng.percent(35);
      // structure
      params.structure.maxShapeWidthCells = t ? 2 : 3;
      params.structure.maxShapeHeightCells = cellSize > 90 ? 6 : 8;
      params.structure.maxStepCount = cellSize > 120 ? 3 : 4;
      params.structure.extrusionNoiseScale = rng.percent(30) ? rng.int(1, 100) : rng.int(1000, 2000);
      // extrusionLengthWeights: always consume conditional draws for w4, w5
      const w3C = rng.percent(90) && !t ? 0 : 1;
      const w4Draw = rng.percent(50);
      const w5Draw = rng.percent(50);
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
      params.structure.enableGridReplication = rng.percent(20);
      params.structure.replicationTileSize = [
        rng.int(Math.floor(gridColumns / 3), Math.floor(gridColumns / 2)),
        rng.int(Math.floor(gridRows / 6), Math.floor(gridRows / 2)),
      ];
      params.structure.applyDetailPass = true;
      params.structure.detailNoiseThreshold = cellSize > 120 ? 0 : cellSize > 90 ? 0.01 : 0.1;
      params.structure.detailNoiseScale = rng.float(0.7, 1.0);
      // displacement
      params.displacement.enableSpiralize = rng.percent(t ? 55 : 40);
      params.displacement.spiralizeScale = t ? rng.float(1.0, 1.6) : rng.float(0.7, 1.1);
      // spiralizeStrength: always consume bool + num even when t short-circuits
      const spiralStrCBool = rng.percent(5);
      const spiralStrCNum = spiralStrCBool ? rng.float(1.2, 2.7) : rng.float(0.3, 1.0);
      params.displacement.spiralizeStrength = t ? 0.3 : spiralStrCNum;
      params.displacement.enableWarp = rng.percent(30);
      params.displacement.warpScale = cellSize < 90 ? rng.float(2, 3.2) : rng.float(3, 5);
      params.displacement.warpStrength = rng.float(0.4, 1.1);
      params.displacement.enableWaveNoiseMap = rng.percent(50);
      params.displacement.enableWaveWarpY = rng.percent(85);
      params.displacement.enableWaveWarpX = rng.percent(60);
      // overlay
      params.overlay.gridBleedThroughChance = 20;
      params.overlay.gridLineWeight = rng.float(0.8, 1.1);
      params.displacement.enablePaletteSwap = rng.percent(30);
      params.displacement.paletteSwapScale = rng.float(0.01, 0.015);
      params.displacement.paletteSwapWidth = rng.float(0, 0.4);
      params.displacement.paletteSwapOffset = rng.float(0, 0.001);
      // palette
      params.palette.singlePaletteMode = rng.percent(t ? 50 : 30);
      params.palette.fieldTension = rng.choice([10, 50, 100, 200] as const);
      params.structure.centroidChance =
        cellSize > 100
          ? rng.choice([10, 30, 50, 60] as const)
          : rng.choice([10, 50, 70, 80] as const);
      params.structure.separatePaletteVariants = rng.percent(50);
      params.palette.divisionsX = rng.weighted([{ weight: 2, value: 0 }, { weight: 1, value: 3 }]);
      params.palette.divisionsY = rng.weighted([{ weight: 2, value: 0 }, { weight: 1, value: 3 }]);
      // line
      const shadingCBool = rng.percent(70);
      params.line.shadingStrength = shadingCBool ? rng.float(0.6, 0.75) : rng.float(0.3, 0.6);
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
      params.structure.widthNoiseScale = rng.float(150, 250);
      params.structure.heightNoiseScale = rng.float(120, 220);
      params.structure.rejectNearFrame = true;
      // frameThresholdPx: always consume draw even when cellSize <= 38 skips it
      const frameThreshDDraw = rng.float(1.1, 1.6);
      params.structure.frameThresholdPx =
        cellSize <= 38 ? 1.8 * cellWidthPx : cellWidthPx * frameThreshDDraw;
      params.structure.frameThresholdWarp = cellSize > 50 ? 1 : 4;
      params.structure.applyDetailPass = true;
      params.structure.detailNoiseThreshold =
        cellSize <= 50 ? rng.float(0.2, 0.23) : rng.float(0.16, 0.18);
      params.structure.detailNoiseScale = Math.max(0.001, (80 - cellSize) * rng.float(1, 1.15));
      params.structure.echoCopyChance = rng.choice([0, 30, 80] as const);
      params.structure.maxEchoCopies = rng.int(2, 5);
      // displacement
      params.displacement.enableWarp = rng.percent(65);
      params.displacement.enableSpiralize = rng.percent(
        params.displacement.enableWarp ? 80 : 60,
      );
      params.displacement.spiralizeScale = cellSize < 36 ? rng.float(0.8, 1.1) : rng.float(0.6, 1.0);
      params.displacement.spiralizeStrength = rng.float(0.3, 0.8);
      params.displacement.spiralMapScale =
        cellSize < 36 ? TRICHRO_DESIGN_WIDTH / 4 : TRICHRO_DESIGN_WIDTH / 8;
      // warpScale: always consume all 3 draws
      const warpDBase = rng.float(1.65, 1.8);
      const warpDBool = rng.percent(25);
      const warpDExtra = rng.float(0.9, 1.1);
      params.displacement.warpScale = warpDBase * (warpDBool ? 1.5 : warpDExtra);
      params.displacement.warpStrength = 1;
      const hasWarpEffect =
        params.displacement.enableWarp || params.displacement.enableSpiralize;
      params.displacement.enableWaveWarpY = rng.percent(hasWarpEffect ? 90 : 40);
      // enableWaveWarpX: always consume draw even when enableWaveWarpY short-circuits
      const waveWarpXDDraw = rng.percent(40);
      params.displacement.enableWaveWarpX = params.displacement.enableWaveWarpY && waveWarpXDDraw;
      params.displacement.enableWaveNoiseMap = rng.percent(50);
      // enableGridReplication: always consume draw even when hasWarpEffect short-circuits
      const gridReplDDraw = rng.percent(20);
      params.structure.enableGridReplication = hasWarpEffect && gridReplDDraw;
      params.structure.polygonPruneChance = hasWarpEffect ? 20 : 50;
      // overlay
      params.overlay.gridBleedThroughChance = 30;
      params.overlay.gridLineWeight = rng.float(0.7, 1.0);
      params.displacement.enablePaletteSwap = rng.percent(50);
      params.displacement.paletteSwapScale = rng.float(0.01, 0.1);
      params.displacement.paletteSwapWidth = rng.float(0, 0.8);
      params.displacement.paletteSwapOffset = rng.float(0, 0.001);
      // palette
      params.palette.fieldTension = rng.choice([10, 50, 100] as const);
      params.structure.centroidChance = rng.choice([0, 50, 70, 80] as const);
      params.structure.separatePaletteVariants = rng.percent(70);
      params.palette.divisionsX = rng.int(0, cellSize <= 35 ? 8 : 4);
      params.palette.divisionsY = rng.int(0, cellSize <= 35 ? 8 : 4);
      // line
      const shadingDBool = rng.percent(80);
      params.line.shadingStrength = shadingDBool ? rng.float(0.65, 0.8) : rng.float(0.2, 0.65);
      break;
    }
  }
}

export function traitsToParams(
  traits: TrichroTraits & { entropy: number },
): Partial<TrichroParams> {
  const normalizedTraits = normalizeTraits({ ...traits, version: 0 });
  const exploreSeed = encodeSeed(normalizedTraits, normalizedTraits.entropy);
  const seeds = deriveOwnedSeeds(exploreSeed, TRICHRO_RANDOM_SEED_LABELS);
  const params = createDefaultTrichroDomains(seeds.structure);
  params.exploreSeed = exploreSeed;

  params.structure.seed = seeds.structure;
  params.palette.seed = seeds.palette;
  params.line.seed = seeds.line;
  params.displacement.seed = seeds.displacement;
  params.overlay.seed = seeds.overlay;

  // Set gridCellSize before profile defaults — profiles read it to derive ranges
  params.structure.gridCellSize = mapBaseScale(normalizedTraits.baseScale);
  params.structure.setupProfile = mapGenomeBase(normalizedTraits.genomeBase);

  // Profile-aware defaults: fills ~25 structural/displacement/overlay/palette params
  const profileRng = createRandomRoot(seeds.profile, { algorithm: 'trichro' })
    .stream(TRICHRO_RANDOM_STREAMS.profileDefaults);
  applyProfileDefaults(params, params.structure.setupProfile, profileRng);

  // Trait overrides — each Object.assign overwrites the profile-derived values for
  // the specific fields that trait controls; profile values remain for everything else
  params.palette.variantRangeBase = mapPaletteRange(normalizedTraits.paletteRange);
  params.palette.variantRangeAlt = params.palette.variantRangeBase;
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
  const colourUniformity = mapColourUniformity(normalizedTraits.colourUniformity);
  Object.assign(params.palette, colourUniformity.palette);
  Object.assign(params.structure, colourUniformity.structure);
  const colourIntersection = mapColourIntersectionRange(normalizedTraits.colourIntersectionRange);
  Object.assign(params.palette, colourIntersection.palette);
  Object.assign(params.displacement, colourIntersection.displacement);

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
    params.palette.lightnessJitter = 0;
    params.line.shadingStrength = 0.1;
  }

  return params;
}

export function randomTraits(
  lockedTraits: Set<string>,
  currentTraits: TrichroTraits,
  rng = createRandomRoot(Date.now(), { algorithm: 'trichro-ui' }).stream('random-traits'),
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
    result[key] = rng.choice(pool) ?? result[key];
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
