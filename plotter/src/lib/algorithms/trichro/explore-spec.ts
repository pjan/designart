import type { ExploreSpec, ExploreTraitsState, TraitSpec } from '$algorithms/types.ts';
import {
  createDefaultTrichroDomains,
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
  directionality: ['Very Loose', 'Loose', 'Medium', 'Tight', 'Very Tight', 'Almost Forced', 'Forced'],
  genPaletteBias: ['N/A', 'Calm', 'Assertive', 'Rich', 'Toasty', 'Chilled'],
  allowedCurvature: ['Rigid', 'Single Axis', 'Oroborous'],
  colourUniformity: ['None', 'Medium', 'High'],
  colourIntersectionRange: ['1 to 1', 'Shuffle', 'Low', 'Medium', 'High'],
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
  multiplier *= ENTROPY_MODULUS;
  encoded += 0 * multiplier;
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
  const version = Math.floor(cursor / ENTROPY_MODULUS);
  return normalizeTraits({
    ...decoded,
    entropy,
    version,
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

function mapDisplacement(value: string): Pick<
  TrichroParams['displacement'],
  | 'enableWarpLayer'
  | 'enableUvSpiralize'
  | 'enableWaveWarpX'
  | 'enableWaveWarpY'
  | 'enableWaveOffAxisX'
  | 'enableWaveOffAxisY'
  | 'uvWarpScale'
  | 'uvWarpStrength'
  | 'uvSpiralizeScale'
  | 'uvSpiralizeStrength'
> {
  switch (value) {
    case 'Imperfect':
      return {
        enableWarpLayer: false,
        enableUvSpiralize: false,
        enableWaveWarpX: false,
        enableWaveWarpY: true,
        enableWaveOffAxisX: false,
        enableWaveOffAxisY: false,
        uvWarpScale: 2.2,
        uvWarpStrength: 0.6,
        uvSpiralizeScale: 1,
        uvSpiralizeStrength: 0.4,
      };
    case 'Advections':
      return {
        enableWarpLayer: true,
        enableUvSpiralize: true,
        enableWaveWarpX: true,
        enableWaveWarpY: true,
        enableWaveOffAxisX: false,
        enableWaveOffAxisY: false,
        uvWarpScale: 3.1,
        uvWarpStrength: 1,
        uvSpiralizeScale: 1,
        uvSpiralizeStrength: 0.9,
      };
    case 'No Limits':
      return {
        enableWarpLayer: true,
        enableUvSpiralize: true,
        enableWaveWarpX: true,
        enableWaveWarpY: true,
        enableWaveOffAxisX: true,
        enableWaveOffAxisY: true,
        uvWarpScale: 3.8,
        uvWarpStrength: 1.2,
        uvSpiralizeScale: 1.15,
        uvSpiralizeStrength: 1.1,
      };
    default:
      return {
        enableWarpLayer: true,
        enableUvSpiralize: false,
        enableWaveWarpX: false,
        enableWaveWarpY: true,
        enableWaveOffAxisX: false,
        enableWaveOffAxisY: false,
        uvWarpScale: 2.6,
        uvWarpStrength: 0.8,
        uvSpiralizeScale: 1,
        uvSpiralizeStrength: 0.6,
      };
  }
}

function mapAllowedCurvature(value: string): Pick<
  TrichroParams['displacement'],
  'enableWaveWarpX' | 'enableWaveWarpY' | 'enableWaveOffAxisX' | 'enableWaveOffAxisY' | 'enableUvSpiralize'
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

function mapPackerBias(value: string): Pick<
  TrichroParams['structure'],
  'echoCopyChance' | 'maxEchoCopies' | 'polygonPruneChance' | 'groupSkipChance' | 'enableGridReplication'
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

function mapColourUniformity(value: string): Pick<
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
  palette: Pick<TrichroParams['palette'], 'paletteVariantPercentAlt' | 'separatePaletteVariants'>;
  overlay: Pick<TrichroParams['overlay'], 'enablePaletteSwapWarp'>;
} {
  switch (value) {
    case 'Shuffle':
      return {
        palette: {
          paletteVariantPercentAlt: 70,
          separatePaletteVariants: true,
        },
        overlay: {
          enablePaletteSwapWarp: true,
        },
      };
    case 'Low':
      return {
        palette: {
          paletteVariantPercentAlt: 40,
          separatePaletteVariants: true,
        },
        overlay: {
          enablePaletteSwapWarp: false,
        },
      };
    case 'Medium':
      return {
        palette: {
          paletteVariantPercentAlt: 70,
          separatePaletteVariants: true,
        },
        overlay: {
          enablePaletteSwapWarp: false,
        },
      };
    case 'High':
      return {
        palette: {
          paletteVariantPercentAlt: 100,
          separatePaletteVariants: true,
        },
        overlay: {
          enablePaletteSwapWarp: true,
        },
      };
    default:
      return {
        palette: {
          paletteVariantPercentAlt: 100,
          separatePaletteVariants: false,
        },
        overlay: {
          enablePaletteSwapWarp: false,
        },
      };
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

  params.structure.setupProfile = mapGenomeBase(normalizedTraits.genomeBase);
  params.structure.gridCellSize = mapBaseScale(normalizedTraits.baseScale);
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
  params.line.lineContrast = normalizedTraits.lineWork === 'Yes' ? 1 : 0;
  params.line.outlineChance = normalizedTraits.lineWork === 'Yes' ? 100 : 0;

  Object.assign(params.structure, mapDirectionality(normalizedTraits.directionality));
  Object.assign(params.displacement, mapDisplacement(normalizedTraits.displacement));
  Object.assign(params.displacement, mapAllowedCurvature(normalizedTraits.allowedCurvature));
  Object.assign(params.structure, mapPackerBias(normalizedTraits.packerBias));
  Object.assign(params.palette, mapColourUniformity(normalizedTraits.colourUniformity));
  const colourIntersection = mapColourIntersectionRange(normalizedTraits.colourIntersectionRange);
  Object.assign(params.palette, colourIntersection.palette);
  Object.assign(params.overlay, colourIntersection.overlay);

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
