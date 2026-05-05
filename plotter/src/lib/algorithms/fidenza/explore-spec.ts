import type { ExploreSpec, ExploreTraitsState, TraitSpec } from '$algorithms/types.ts';
import { createRandomRoot, deriveSeed, type RandomStream } from '$lib/random';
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
  scale: string;       // drives both width distribution AND density (coupled, like original V)
  turbulence: string;
  angles: string;
  rendering: string;
  spiral: string;
  margin: string;
  collision: string;
  palette: string;
}

// ─── Bit encoding lookup tables ──────────────────────────────────────────────

// Bit layout (30 bits total, density removed — scale implies density):
//  0–2:  scale       (3 bits, 7 values)
//  3–4:  turbulence  (2 bits, 4 values)
//  5:    angles      (1 bit)
//  6–7:  rendering   (2 bits, 4 values)
//  8:    spiral      (1 bit)
//  9:    margin      (1 bit)
//  10–11: collision  (2 bits, 3 values)
//  12–16: palette    (5 bits, 14 named values + fallbacks)
//  17–27: entropy    (11 bits)
//  28–29: version    (2 bits)

const SCALE_BITS: Record<string, number> = {
  small: 0, medium: 1, large: 2, jumbo: 3, jumboXL: 4, uniform: 5, microUniform: 6,
};
const TURBULENCE_BITS: Record<string, number> = { low: 0, med: 1, high: 2, none: 3 };
const ANGLES_BITS: Record<string, number> = { curved: 0, sharp: 1 };
const RENDERING_BITS: Record<string, number> = {
  standard: 0, superBlocks: 1, softShapes: 2, outlined: 3,
};
const SPIRAL_BITS: Record<string, number> = { no: 0, yes: 1 };
const MARGIN_BITS: Record<string, number> = { no: 0, yes: 1 };
const COLLISION_BITS: Record<string, number> = { noOverlap: 0, relaxed: 1, anywhereGoes: 2 };
const PALETTE_SLOT: Record<string, number> = {
  luxe: 0, rad: 1, golfSocks: 2, politique: 3, am: 4, rose: 5, baked: 6,
  whiteMono: 7, black: 8, partyTime: 9, cool: 10, whiteOnCream: 11,
  luxeDerived: 12, darkLifestyle: 13,
};

// Reverse lookups
const SCALE_NAMES = [
  'small', 'medium', 'large', 'jumbo', 'jumboXL', 'uniform', 'microUniform', 'medium',
] as const;
const TURBULENCE_NAMES = ['low', 'med', 'high', 'none'] as const;
const ANGLES_NAMES = ['curved', 'sharp'] as const;
const RENDERING_NAMES = ['standard', 'superBlocks', 'softShapes', 'outlined'] as const;
const SPIRAL_NAMES = ['no', 'yes'] as const;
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

// ─── Encode / Decode ─────────────────────────────────────────────────────────

export function encodeSeed(traits: FidenzaTraits, entropy: number): number {
  const version = 0;
  let seed = 0;
  seed |= (SCALE_BITS[traits.scale] ?? 0) << 0;
  seed |= (TURBULENCE_BITS[traits.turbulence] ?? 0) << 3;
  seed |= (ANGLES_BITS[traits.angles] ?? 0) << 5;
  seed |= (RENDERING_BITS[traits.rendering] ?? 0) << 6;
  seed |= (SPIRAL_BITS[traits.spiral] ?? 0) << 8;
  seed |= (MARGIN_BITS[traits.margin] ?? 0) << 9;
  seed |= (COLLISION_BITS[traits.collision] ?? 0) << 10;
  seed |= (PALETTE_SLOT[traits.palette] ?? 0) << 12;
  seed |= (entropy & 0x7ff) << 17;
  seed |= (version & 0x3) << 28;
  return seed >>> 0;
}

export function decodeSeed(seed: number): ExploreTraitsState<FidenzaTraits> {
  seed = seed >>> 0;
  const version = (seed >>> 28) & 0x3;
  const scale      = SCALE_NAMES[(seed >>> 0) & 0x7]        ?? SCALE_NAMES[0]      ?? 'medium';
  const turbulence = TURBULENCE_NAMES[(seed >>> 3) & 0x3]   ?? TURBULENCE_NAMES[0] ?? 'med';
  const angles     = ANGLES_NAMES[(seed >>> 5) & 0x1]       ?? ANGLES_NAMES[0]     ?? 'curved';
  const rendering  = RENDERING_NAMES[(seed >>> 6) & 0x3]    ?? RENDERING_NAMES[0]  ?? 'standard';
  const spiral     = SPIRAL_NAMES[(seed >>> 8) & 0x1]       ?? SPIRAL_NAMES[0]     ?? 'no';
  const margin     = MARGIN_NAMES[(seed >>> 9) & 0x1]       ?? MARGIN_NAMES[0]     ?? 'no';
  const collision  = COLLISION_NAMES[(seed >>> 10) & 0x3]   ?? COLLISION_NAMES[0]  ?? 'noOverlap';
  const palette    = PALETTE_BY_SLOT[(seed >>> 12) & 0x1f]  ?? PALETTE_BY_SLOT[0]  ?? 'luxe';
  return {
    scale, turbulence, angles, rendering, spiral, margin, collision, palette,
    entropy: (seed >>> 17) & 0x7ff,
    version,
  };
}

export function extractEntropy(seed: number): number {
  return (seed >>> 17) & 0x7ff;
}

export function replaceEntropy(seed: number, entropy: number): number {
  const cleared = seed & ~(0x7ff << 17);
  return (cleared | ((entropy & 0x7ff) << 17)) >>> 0;
}

export function normalizeTraits(
  traits: ExploreTraitsState<FidenzaTraits>,
): ExploreTraitsState<FidenzaTraits> {
  // jumbo/jumboXL + sharp angles produces very short, boxy curves.
  // Force curved when scale is jumbo or larger.
  if ((traits.scale === 'jumbo' || traits.scale === 'jumboXL') && traits.angles === 'sharp') {
    return { ...traits, angles: 'curved' };
  }
  return traits;
}

// ─── Trait → Param mapping ───────────────────────────────────────────────────

export function traitsToParams(
  traits: FidenzaTraits & { entropy: number },
): Partial<FidenzaParams> {
  const exploreSeed = encodeSeed(traits, traits.entropy);
  const shapeSeed = deriveSeed(encodeSeed({
    ...traits,
    rendering: 'standard',
    palette: 'luxe',
  }, traits.entropy), 'shape');
  const segmentationSeed = deriveSeed(encodeSeed({
    ...traits,
    palette: 'luxe',
  }, traits.entropy), 'segmentation');
  const renderingSeed = deriveSeed(encodeSeed({
    ...traits,
    palette: 'luxe',
  }, traits.entropy), 'rendering');
  const appearanceSeed = deriveSeed(encodeSeed({
    ...traits,
    scale: 'medium',
    turbulence: 'med',
    angles: 'curved',
    rendering: 'standard',
    spiral: 'no',
    margin: 'no',
    collision: 'noOverlap',
  }, traits.entropy), 'appearance');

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
    fbmOctaves: 4,
    fbmGain: 0.5,
    cReal: -0.7,
    cImag: 0.27,
    iterations: 4,
    folds: 3,
    frequency2: 0.005,
    harmonics: 4,
    variant: '',
    portraitA: 1.0,
    portraitB: 1.0,
    noiseSeed: 0,
  };

  // Turbulence base → field layer properties, typed exhaustively.
  const TURBULENCE_FIELD_LAYERS: Record<FidenzaTurbulence, Pick<FieldLayer, 'type' | 'noiseScale' | 'angleMultiplier'>> = {
    none: { type: 'constant', noiseScale: 0,      angleMultiplier: 1 },
    low:  { type: 'perlin',   noiseScale: 0.0002, angleMultiplier: 2 },
    med:  { type: 'perlin',   noiseScale: 0.0006, angleMultiplier: 2 },
    high: { type: 'perlin',   noiseScale: 0.002,  angleMultiplier: 2 },
  };

  // Spiral override — replaces the turbulence layer entirely when active.
  const SPIRAL_FIELD_LAYER: Pick<FieldLayer, 'type' | 'spiralRamp' | 'centerX' | 'centerY'> = {
    type: 'spiral',
    spiralRamp: Math.PI / (1.5 * 1500),
    centerX: 0.5,
    centerY: 0.4,
  };

  const dirIdx = traits.entropy & 0x7;
  const directionAngle = traits.turbulence === 'none'
    ? (DIRECTION_ANGLES[dirIdx] ?? DIRECTION_ANGLES[0] ?? 0)
    : 0;

  const baseLayer = traits.spiral === 'yes'
    ? { ...defaultLayer, ...SPIRAL_FIELD_LAYER }
    : { ...defaultLayer, ...TURBULENCE_FIELD_LAYERS[traits.turbulence as FidenzaTurbulence], angle: directionAngle };

  const fieldLayers: FieldLayer[] = [baseLayer];

  // V-coupled map: each scale value sets width params AND density together,
  // matching the original's V1–V7 joint distribution.
  // Density is derived from V in the original:
  //   V1/V7 (micro/jumboXL) → highAF
  //   V6 (jumbo)            → high
  //   V2 (small)            → high:60%, med:35%, low:5%  (approximated as high)
  //   V3/V4/V5              → med:70%, high:20%, low:10% (approximated as medium)
  const vMap: Record<string, {
    uniformWidth: boolean;
    minWidth: number;
    maxWidth: number;
    widthSkew: number;
    uniformWidthValue: number;
    maxSpawnAttempts: number;
    maxGenerationTime: number;
  }> = {
    small:       { uniformWidth: false, minWidth:  3, maxWidth:  22, widthSkew: -0.5, uniformWidthValue: 30, maxSpawnAttempts:  4000, maxGenerationTime:  60000 },
    medium:      { uniformWidth: false, minWidth:  5, maxWidth:  55, widthSkew: -0.2, uniformWidthValue: 30, maxSpawnAttempts:  4000, maxGenerationTime:  60000 },
    large:       { uniformWidth: false, minWidth:  8, maxWidth: 110, widthSkew:  0.0, uniformWidthValue: 30, maxSpawnAttempts:  4000, maxGenerationTime:  60000 },
    jumbo:       { uniformWidth: false, minWidth: 15, maxWidth: 200, widthSkew:  0.2, uniformWidthValue: 30, maxSpawnAttempts:  8000, maxGenerationTime:  90000 },
    jumboXL:     { uniformWidth: false, minWidth: 40, maxWidth: 400, widthSkew:  0.5, uniformWidthValue: 30, maxSpawnAttempts: 20000, maxGenerationTime: 180000 },
    uniform:     { uniformWidth: true,  minWidth: 28, maxWidth:  28, widthSkew:  0.0, uniformWidthValue: 28, maxSpawnAttempts:  4000, maxGenerationTime:  60000 },
    microUniform:{ uniformWidth: true,  minWidth:  4, maxWidth:   4, widthSkew:  0.0, uniformWidthValue:  4, maxSpawnAttempts: 20000, maxGenerationTime: 180000 },
  };

  const renderingTraitMap: Record<
    string,
    {
      renderMode: FidenzaRenderMode;
      segmentMode: 'standard' | 'singleBody';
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
      segmentCountPerSide: 0, // 0 = original weighted distribution per curve
      segmentSpan: 0.18,
      segmentSpanVariance: 0.05,
      centerBodyBias: 0.72,
      segmentSymmetry: 0.55,
    },
    // "Super Blocks" in the on-chain collection (24%) = original's monoChunk:
    // each curve is rendered as one solid-colour body. The original achieves this
    // by setting sl=2*hw so segment length equals curve width, which makes N*fSnap >= 1
    // for typical jumbo curves → the entire ribbon gets one colour.
    // Port equivalent: singleBody segmentation.
    superBlocks: {
      renderMode: 'solid',
      segmentMode: 'singleBody',
      segmentCountPerSide: 0,
      segmentSpan: 0.2,
      segmentSpanVariance: 0.0,
      centerBodyBias: 1.0,
      segmentSymmetry: 0.0,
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
      segmentCountPerSide: 0,
      segmentSpan: 0.18,
      segmentSpanVariance: 0.04,
      centerBodyBias: 0.75,
      segmentSymmetry: 0.7,
    },
  };

  // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
  const defaultV = (vMap['jumbo'] ?? vMap['medium'])!;
  const defaultRendering = {
    renderMode: 'solid' as FidenzaRenderMode,
    segmentMode: 'standard' as const,
    segmentCountPerSide: 0,
    segmentSpan: 0.18,
    segmentSpanVariance: 0.05,
    centerBodyBias: 0.72,
    segmentSymmetry: 0.55,
  };

  const v = vMap[traits.scale] ?? defaultV;
  const rendering =
    renderingTraitMap[traits.rendering] ?? renderingTraitMap.standard ?? defaultRendering;
  // superBlocks does NOT imply sharp angles — collection shows 24% superBlocks but only 3.4% sharp.
  const shapeAngles = traits.angles === 'sharp' ? 'sharp' : 'curved';

  params.shape = {
    ...params.shape,
    seed: shapeSeed,
    canvasWidth: 1500,
    canvasHeight: 1800,
    stepLength: 5,
    maxSteps: 500,
    maxSpawnAttempts: v.maxSpawnAttempts,
    maxGenerationTime: v.maxGenerationTime,
    collisionMargin: 2,
    marginInset: 0,
    fieldLayers,
    scalePreset: traits.scale as FidenzaScalePreset,
    widthBucketValue: v.uniformWidth
      ? v.uniformWidthValue
      : Math.round((v.minWidth + v.maxWidth) / 2),
    turbulence: traits.turbulence as FidenzaTurbulence,
    shapeAngles,
    spiral: traits.spiral === 'yes',
    margin: traits.margin === 'yes',
    collisionMode: traits.collision as FidenzaCollisionMode,
    borderWidth: traits.margin === 'yes' ? 75 : 0,
    minWidth: v.minWidth,
    maxWidth: v.maxWidth,
    widthSkew: v.widthSkew,
    uniformWidth: v.uniformWidth,
    uniformWidthValue: v.uniformWidthValue,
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
    // Original superBlockMode quantises to pi(0.2) = 36° = 2π/10 increments → angleDivisor=10.
    angleDivisor: shapeAngles === 'sharp' ? 10 : 0,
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

// Weights are derived from exact on-chain collection statistics (999 tokens).
// Raw counts collected from token.artblocks.io/78000000–78000998, divided by ~10
// to keep pool sizes manageable while preserving ratios faithfully.
export const EXPLORE_WEIGHTS: Record<keyof FidenzaTraits, Record<string, number>> = {
  scale: {
    // Jumbo:512 Uniform:189 Large:181 MicroUniform:38 Medium:35 JumboXL:30 Small:14
    jumbo:        51,
    uniform:      19,
    large:        18,
    microUniform:  4,
    medium:        4,
    jumboXL:       3,
    small:         1,
  },
  turbulence: {
    // Med:427 Low:220 High:203 None:149
    med:  43,
    low:  22,
    high: 20,
    none: 15,
  },
  angles: {
    // Curved:965 Sharp:34
    curved: 97,
    sharp:   3,
  },
  rendering: {
    // Standard≈508 SuperBlocks:241 SoftShapes:150 Outlined:100
    standard:    51,
    superBlocks: 24,
    softShapes:  15,
    outlined:    10,
  },
  spiral: {
    // No:964 Yes:35
    no:  96,
    yes:  4,
  },
  margin: {
    // Yes:572 No:427
    yes: 57,
    no:  43,
  },
  collision: {
    // NoOverlap:952 AnythingGoes:30 Relaxed:17
    noOverlap:    95,
    anywhereGoes:  3,
    relaxed:       2,
  },
  palette: {
    // Luxe:528 GolfSocks:111 Rad:86 Politique:64 Baked:47 WhiteMono:37
    // AM:30 Black:26 Rose:22 Cool:12 LuxeDerived:11 WhiteOnCream:10
    // PartyTime:9 DarkLifestyle:6
    luxe:          53,
    golfSocks:     11,
    rad:            9,
    politique:      6,
    baked:          5,
    whiteMono:      4,
    am:             3,
    black:          3,
    rose:           2,
    cool:           1,
    luxeDerived:    1,
    whiteOnCream:   1,
    partyTime:      1,
    darkLifestyle:  1,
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

const defaultRandomTraitsRng = createRandomRoot(Date.now(), { algorithm: 'fidenza-ui' })
  .stream('random-traits');

export function randomTraits(
  lockedTraits: Set<string>,
  currentTraits: FidenzaTraits,
  rng: RandomStream = defaultRandomTraitsRng,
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
    const picked = rng.choice(pool);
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
