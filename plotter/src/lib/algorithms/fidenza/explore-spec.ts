import type { ExploreSpec, ExploreTraitsState, TraitSpec } from '$algorithms/types.ts';
import {
  createDefaultFidenzaDomains,
  type FidenzaCollisionMode,
  type FidenzaParams,
  type FieldLayer,
  type FidenzaRenderMode,
  type FidenzaScalePreset,
  type FidenzaTurbulence,
} from './params.ts';

// ─── FidenzaTraits ───────────────────────────────────────────────────────────

export interface FidenzaTraits {
  scale: string;
  turbulence: string;
  angles: string;
  rendering: string;
  spiral: string;
  density: string;
  margin: string;
  collision: string;
  palette: string;
}

// ─── Bit encoding lookup tables ──────────────────────────────────────────────

const SCALE_BITS: Record<string, number> = {
  small: 0,
  medium: 1,
  large: 2,
  jumbo: 3,
  jumboXL: 4,
  uniform: 5,
  microUniform: 6,
};
const TURBULENCE_BITS: Record<string, number> = { low: 0, med: 1, high: 2, none: 3 };
const ANGLES_BITS: Record<string, number> = { curved: 0, sharp: 1 };
const RENDERING_BITS: Record<string, number> = {
  standard: 0,
  superBlocks: 1,
  softShapes: 2,
  outlined: 3,
};
const SPIRAL_BITS: Record<string, number> = { no: 0, yes: 1 };
const DENSITY_BITS: Record<string, number> = { low: 0, medium: 1, high: 2, highAF: 3 };
const MARGIN_BITS: Record<string, number> = { no: 0, yes: 1 };
const COLLISION_BITS: Record<string, number> = { noOverlap: 0, relaxed: 1, anywhereGoes: 2 };
const PALETTE_SLOT: Record<string, number> = {
  luxe: 0,
  rad: 1,
  golfSocks: 2,
  politique: 3,
  am: 4,
  rose: 5,
  baked: 6,
  whiteMono: 7,
  black: 8,
  partyTime: 9,
  cool: 10,
  whiteOnCream: 11,
  luxeDerived: 12,
  darkLifestyle: 13,
};

// Reverse lookups
const SCALE_NAMES = [
  'small',
  'medium',
  'large',
  'jumbo',
  'jumboXL',
  'uniform',
  'microUniform',
  'medium',
] as const;
const TURBULENCE_NAMES = ['low', 'med', 'high', 'none'] as const;
const ANGLES_NAMES = ['curved', 'sharp'] as const;
const RENDERING_NAMES = ['standard', 'superBlocks', 'softShapes', 'outlined'] as const;
const SPIRAL_NAMES = ['no', 'yes'] as const;
const DENSITY_NAMES = ['low', 'medium', 'high', 'highAF'] as const;
const MARGIN_NAMES = ['no', 'yes'] as const;
const COLLISION_NAMES = ['noOverlap', 'relaxed', 'anywhereGoes', 'noOverlap'] as const;
const PALETTE_BY_SLOT = [
  'luxe',
  'rad',
  'golfSocks',
  'politique',
  'am',
  'rose',
  'baked',
  'whiteMono',
  'black',
  'partyTime',
  'cool',
  'whiteOnCream',
  'luxeDerived',
  'darkLifestyle',
  // slots 14–31 → luxe fallback
  'luxe',
  'luxe',
  'luxe',
  'luxe',
  'luxe',
  'luxe',
  'luxe',
  'luxe',
  'luxe',
  'luxe',
  'luxe',
  'luxe',
  'luxe',
  'luxe',
  'luxe',
  'luxe',
  'luxe',
  'luxe',
] as const;

// ─── Canonical Fidenza base angles (for turbulence: none) ────────────────────

const DIRECTION_ANGLES = [
  Math.PI * 0.5, // 0: straight up/down
  Math.PI * 0.0, // 1: straight right
  Math.PI * 0.25, // 2: diagonal NE
  Math.PI * 0.75, // 3: diagonal NW
  Math.PI * 0.05, // 4: near-horizontal right
  Math.PI * 0.95, // 5: near-horizontal left
  Math.PI * 0.45, // 6: near-vertical up
  Math.PI * 0.55, // 7: near-vertical down
] as const;

function deriveOwnedSeed(
  traits: FidenzaTraits,
  entropy: number,
  overrides: Partial<FidenzaTraits>,
  salt = 0,
): number {
  return (encodeSeed({ ...traits, ...overrides }, entropy) ^ salt) & 0x3fffffff;
}

// ─── Encode / Decode ─────────────────────────────────────────────────────────

export function encodeSeed(traits: FidenzaTraits, entropy: number): number {
  const version = 0;
  let seed = 0;
  seed |= (SCALE_BITS[traits.scale] ?? 0) << 0;
  seed |= (TURBULENCE_BITS[traits.turbulence] ?? 0) << 3;
  seed |= (ANGLES_BITS[traits.angles] ?? 0) << 5;
  seed |= (RENDERING_BITS[traits.rendering] ?? 0) << 6;
  seed |= (SPIRAL_BITS[traits.spiral] ?? 0) << 8;
  seed |= (DENSITY_BITS[traits.density] ?? 0) << 9;
  seed |= (MARGIN_BITS[traits.margin] ?? 0) << 11;
  seed |= (COLLISION_BITS[traits.collision] ?? 0) << 12;
  seed |= (PALETTE_SLOT[traits.palette] ?? 0) << 14;
  seed |= (entropy & 0x7ff) << 19;
  seed |= (version & 0x3) << 30;
  return seed >>> 0;
}

export function decodeSeed(seed: number): ExploreTraitsState<FidenzaTraits> {
  seed = seed >>> 0;
  const version = (seed >>> 30) & 0x3;
  const scale = SCALE_NAMES[(seed >>> 0) & 0x7] ?? SCALE_NAMES[0] ?? 'medium';
  const turbulence = TURBULENCE_NAMES[(seed >>> 3) & 0x3] ?? TURBULENCE_NAMES[0] ?? 'med';
  const angles = ANGLES_NAMES[(seed >>> 5) & 0x1] ?? ANGLES_NAMES[0] ?? 'sharp';
  const rendering = RENDERING_NAMES[(seed >>> 6) & 0x3] ?? RENDERING_NAMES[0] ?? 'standard';
  const spiral = SPIRAL_NAMES[(seed >>> 8) & 0x1] ?? SPIRAL_NAMES[0] ?? 'spiralOut';
  const density = DENSITY_NAMES[(seed >>> 9) & 0x3] ?? DENSITY_NAMES[0] ?? 'medium';
  const margin = MARGIN_NAMES[(seed >>> 11) & 0x1] ?? MARGIN_NAMES[0] ?? 'framed';
  const collision = COLLISION_NAMES[(seed >>> 12) & 0x3] ?? COLLISION_NAMES[0] ?? 'soft';
  const palette = PALETTE_BY_SLOT[(seed >>> 14) & 0x1f] ?? PALETTE_BY_SLOT[0] ?? 'luxe';
  return {
    scale,
    turbulence,
    angles,
    rendering,
    spiral,
    density,
    margin,
    collision,
    palette,
    entropy: (seed >>> 19) & 0x7ff,
    version,
  };
}

export function extractEntropy(seed: number): number {
  return (seed >>> 19) & 0x7ff;
}

export function replaceEntropy(seed: number, entropy: number): number {
  const cleared = seed & ~(0x7ff << 19);
  return (cleared | ((entropy & 0x7ff) << 19)) >>> 0;
}

export function normalizeTraits(
  traits: ExploreTraitsState<FidenzaTraits>,
): ExploreTraitsState<FidenzaTraits> {
  if (traits.rendering !== 'superBlocks') return traits;
  return {
    ...traits,
    angles: 'sharp',
  };
}

// ─── Trait → Param mapping ───────────────────────────────────────────────────

export function traitsToParams(
  traits: FidenzaTraits & { entropy: number },
): Partial<FidenzaParams> {
  const exploreSeed = encodeSeed(traits, traits.entropy);
  const shapeSeed = deriveOwnedSeed(traits, traits.entropy, {
    rendering: 'standard',
    palette: 'luxe',
  });
  const segmentationSeed = deriveOwnedSeed(
    traits,
    traits.entropy,
    {
      palette: 'luxe',
    },
    0x13579b,
  );
  const renderingSeed = deriveOwnedSeed(
    traits,
    traits.entropy,
    {
      palette: 'luxe',
    },
    0x2468ac,
  );
  const appearanceSeed = deriveOwnedSeed(
    traits,
    traits.entropy,
    {
      scale: 'medium',
      turbulence: 'med',
      angles: 'curved',
      rendering: 'standard',
      spiral: 'no',
      density: 'medium',
      margin: 'no',
      collision: 'noOverlap',
    },
    0x369cde,
  );

  const params = createDefaultFidenzaDomains(shapeSeed);

  const defaultLayer: Omit<FieldLayer, 'type'> = {
    weight: 1.0,
    angle: 0,
    spiralRamp: 0.001,
    frequency: 0.001,
    phaseOffset: 0,
    noiseScale: 0,
    angleMultiplier: 1,
    warpAmount: 0,
    obstacleRadius: 0.15,
    centerX: 0.5,
    centerY: 0.5,
    centerX2: 0.67,
    centerY2: 0.5,
    formula: '',
  };

  let fieldLayers: FieldLayer[];
  if (traits.turbulence === 'none') {
    const dirIdx = traits.entropy & 0x7;
    fieldLayers = [
      {
        ...defaultLayer,
        type: 'constant',
        angle: DIRECTION_ANGLES[dirIdx] ?? DIRECTION_ANGLES[0] ?? 0,
      },
    ];
  } else {
    const turbNoiseScale: Record<string, number> = { low: 0.0002, med: 0.0006, high: 0.002 };
    fieldLayers = [
      {
        ...defaultLayer,
        type: 'perlin',
        noiseScale: turbNoiseScale[traits.turbulence] ?? 0.0006,
        angleMultiplier: 2,
      },
    ];
  }

  // Spiral overrides field layer
  if (traits.spiral === 'yes') {
    fieldLayers[0] = {
      ...defaultLayer,
      type: 'spiral',
      spiralRamp: Math.PI / (1.5 * 1500),
      centerX: 0.5,
      centerY: 0.4,
    };
  }

  const scaleMap: Record<
    string,
    {
      uniformWidth: boolean;
      minWidth: number;
      maxWidth: number;
      widthSkew: number;
      uniformWidthValue: number;
    }
  > = {
    small: {
      uniformWidth: false,
      minWidth: 3,
      maxWidth: 22,
      widthSkew: -0.5,
      uniformWidthValue: 30,
    },
    medium: {
      uniformWidth: false,
      minWidth: 5,
      maxWidth: 55,
      widthSkew: -0.2,
      uniformWidthValue: 30,
    },
    large: { uniformWidth: false, minWidth: 8, maxWidth: 110, widthSkew: 0, uniformWidthValue: 30 },
    jumbo: {
      uniformWidth: false,
      minWidth: 15,
      maxWidth: 200,
      widthSkew: 0.2,
      uniformWidthValue: 30,
    },
    jumboXL: {
      uniformWidth: false,
      minWidth: 40,
      maxWidth: 400,
      widthSkew: 0.5,
      uniformWidthValue: 30,
    },
    uniform: {
      uniformWidth: true,
      minWidth: 28,
      maxWidth: 28,
      widthSkew: 0,
      uniformWidthValue: 28,
    },
    microUniform: {
      uniformWidth: true,
      minWidth: 4,
      maxWidth: 4,
      widthSkew: 0,
      uniformWidthValue: 4,
    },
  };

  const renderingTraitMap: Record<
    string,
    {
      renderMode: FidenzaRenderMode;
      segmentMode: 'standard' | 'superBlocks' | 'singleBody';
      segmentCountPerSide: number;
      segmentSpan: number;
      segmentSpanVariance: number;
      centerBodyBias: number;
      segmentSymmetry: number;
    }
  > = {
    standard: {
      renderMode: 'solid',
      segmentMode: 'standard',
      segmentCountPerSide: 3,
      segmentSpan: 0.18,
      segmentSpanVariance: 0.05,
      centerBodyBias: 0.72,
      segmentSymmetry: 0.55,
    },
    superBlocks: {
      renderMode: 'solid',
      segmentMode: 'superBlocks',
      segmentCountPerSide: 2,
      segmentSpan: 0.24,
      segmentSpanVariance: 0.03,
      centerBodyBias: 0.8,
      segmentSymmetry: 0.85,
    },
    softShapes: {
      renderMode: 'brush',
      segmentMode: 'singleBody',
      segmentCountPerSide: 0,
      segmentSpan: 0.2,
      segmentSpanVariance: 0.06,
      centerBodyBias: 0.68,
      segmentSymmetry: 0.6,
    },
    outlined: {
      renderMode: 'outline',
      segmentMode: 'standard',
      segmentCountPerSide: 3,
      segmentSpan: 0.18,
      segmentSpanVariance: 0.04,
      centerBodyBias: 0.75,
      segmentSymmetry: 0.7,
    },
  };

  const densityMap: Record<string, { maxSpawnAttempts: number; maxGenerationTime: number }> = {
    low: { maxSpawnAttempts: 1000, maxGenerationTime: 30000 },
    medium: { maxSpawnAttempts: 4000, maxGenerationTime: 60000 },
    high: { maxSpawnAttempts: 8000, maxGenerationTime: 90000 },
    highAF: { maxSpawnAttempts: 20000, maxGenerationTime: 180000 },
  };

  const defaultScale = {
    uniformWidth: false,
    minWidth: 5,
    maxWidth: 55,
    widthSkew: -0.2,
    uniformWidthValue: 30,
  };
  const defaultDensity = { maxSpawnAttempts: 4000, maxGenerationTime: 60000 };
  const defaultRendering = {
    renderMode: 'solid' as FidenzaRenderMode,
    segmentMode: 'standard' as const,
    segmentCountPerSide: 3,
    segmentSpan: 0.18,
    segmentSpanVariance: 0.05,
    centerBodyBias: 0.72,
    segmentSymmetry: 0.55,
  };

  const scale = scaleMap[traits.scale] ?? scaleMap.medium ?? defaultScale;
  const density = densityMap[traits.density] ?? densityMap.medium ?? defaultDensity;
  const rendering =
    renderingTraitMap[traits.rendering] ?? renderingTraitMap.standard ?? defaultRendering;
  const forcedSharp = traits.rendering === 'superBlocks';
  const shapeAngles = forcedSharp || traits.angles === 'sharp' ? 'sharp' : 'curved';

  params.shape = {
    ...params.shape,
    seed: shapeSeed,
    canvasWidth: 1500,
    canvasHeight: 1800,
    stepLength: 5,
    maxSteps: 500,
    maxSpawnAttempts: density.maxSpawnAttempts,
    maxGenerationTime: density.maxGenerationTime,
    collisionMargin: 2,
    marginInset: 0,
    fieldLayers,
    scalePreset: traits.scale as FidenzaScalePreset,
    widthBucketValue: scale.uniformWidth
      ? scale.uniformWidthValue
      : Math.round((scale.minWidth + scale.maxWidth) / 2),
    turbulence: traits.turbulence as FidenzaTurbulence,
    shapeAngles,
    spiral: traits.spiral === 'yes',
    margin: traits.margin === 'yes',
    collisionMode: traits.collision as FidenzaCollisionMode,
    borderWidth: traits.margin === 'yes' ? 75 : 0,
    minWidth: scale.minWidth,
    maxWidth: scale.maxWidth,
    widthSkew: scale.widthSkew,
    uniformWidth: scale.uniformWidth,
    uniformWidthValue: scale.uniformWidthValue,
  };

  params.segmentation = {
    ...params.segmentation,
    seed: segmentationSeed,
    segmentMode: rendering.segmentMode,
    segmentCountPerSide: rendering.segmentCountPerSide,
    segmentSpan: rendering.segmentSpan,
    segmentSpanVariance: rendering.segmentSpanVariance,
    centerBodyBias: rendering.centerBodyBias,
    segmentSymmetry: rendering.segmentSymmetry,
    sortByWidth: true,
  };

  params.rendering = {
    ...params.rendering,
    seed: renderingSeed,
    renderMode: rendering.renderMode,
    angleDivisor: shapeAngles === 'sharp' ? 5 : 0,
    edgeStrokeWeight: 0,
    brushDensity: traits.rendering === 'softShapes' ? 2.0 : 0.8,
    brushNoise: traits.rendering === 'softShapes' ? 4 : 3,
    brushOpacity: traits.rendering === 'softShapes' ? 90 : 50,
    brushSpanJitter: traits.rendering === 'softShapes' ? 0.04 : params.rendering.brushSpanJitter,
    brushBoil: traits.rendering === 'softShapes' ? 0.2 : params.rendering.brushBoil,
    boilAmount: 0,
  };

  params.appearance = {
    ...params.appearance,
    seed: appearanceSeed,
    paletteKey: traits.palette,
    texture: 'none',
  };

  params.exploreSeed = exploreSeed;

  return params;
}

// ─── Weighted randomization ──────────────────────────────────────────────────

export const EXPLORE_WEIGHTS: Record<keyof FidenzaTraits, Record<string, number>> = {
  scale: {
    small: 5,
    medium: 20,
    large: 25,
    jumbo: 35,
    jumboXL: 0,
    uniform: 10,
    microUniform: 0,
  },
  turbulence: {
    low: 30,
    med: 40,
    high: 25,
    none: 0,
  },
  angles: {
    curved: 75,
    sharp: 25,
  },
  rendering: {
    standard: 55,
    superBlocks: 20,
    softShapes: 15,
    outlined: 10,
  },
  spiral: {
    no: 75,
    yes: 25,
  },
  density: {
    low: 15,
    medium: 40,
    high: 40,
    highAF: 0,
  },
  margin: {
    no: 50,
    yes: 50,
  },
  collision: {
    noOverlap: 80,
    relaxed: 15,
    anywhereGoes: 5,
  },
  palette: {
    luxe: 55,
    rad: 9,
    golfSocks: 10,
    politique: 5,
    am: 3,
    rose: 2,
    baked: 5,
    whiteMono: 4,
    black: 2,
    partyTime: 1,
    cool: 1,
    whiteOnCream: 0,
    luxeDerived: 0,
    darkLifestyle: 0,
  },
};

export const EXPLORE_TRAIT_META: Record<keyof FidenzaTraits, TraitSpec> = Object.fromEntries(
  Object.entries(EXPLORE_WEIGHTS).map(([key, weights]) => [
    key,
    {
      values: Object.keys(weights),
      weightZero: Object.entries(weights)
        .filter(([, w]) => w === 0)
        .map(([v]) => v),
    },
  ]),
) as unknown as Record<keyof FidenzaTraits, TraitSpec>;

export function randomTraits(
  lockedTraits: Set<string>,
  currentTraits: FidenzaTraits,
): FidenzaTraits {
  const result = { ...currentTraits };
  for (const [traitKey, weights] of Object.entries(EXPLORE_WEIGHTS)) {
    if (lockedTraits.has(traitKey)) continue;
    // Build weighted pool (exclude weight-0)
    const pool: string[] = [];
    for (const [value, weight] of Object.entries(weights)) {
      for (let i = 0; i < weight; i++) pool.push(value);
    }
    if (pool.length === 0) continue;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    if (picked !== undefined) {
      (result as Record<string, string>)[traitKey] = picked;
    }
  }
  return result;
}

// ─── Assembled ExploreSpec ───────────────────────────────────────────────────

export const fidenzaExploreSpec: ExploreSpec<FidenzaParams, FidenzaTraits> = {
  encodeSeed,
  decodeSeed,
  traitsToParams,
  weights: EXPLORE_WEIGHTS,
  traitMeta: EXPLORE_TRAIT_META,
  randomTraits,
  normalizeTraits,
};
