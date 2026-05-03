import type { ExploreSpec, ExploreTraitsState, TraitSpec } from '$algorithms/types.ts';
import { createRandomRoot, deriveSeed, type RandomStream } from '$lib/random';
import {
  createDefaultStairwavesDomains,
  type StairwavesBooleanTrait,
  type StairwavesParams,
  type StairwavesTurbulence,
  type StairwavesWaveCount,
} from './params.ts';
import { STAIRWAVES_PALETTE_NAMES, type StairwavesPaletteName } from './palettes.ts';

export interface StairwavesTraits {
  waveCount: StairwavesWaveCount;
  turbulence: StairwavesTurbulence;
  palette: StairwavesPaletteName | string;
  unevenSurface: StairwavesBooleanTrait;
  outline: StairwavesBooleanTrait;
}

export const STAIRWAVES_TRAIT_ORDER: (keyof StairwavesTraits)[] = [
  'waveCount',
  'turbulence',
  'palette',
  'unevenSurface',
  'outline',
];

export const STAIRWAVES_TRAIT_LABELS: Record<keyof StairwavesTraits, string> = {
  waveCount: 'Wave count',
  turbulence: 'Turbulence',
  palette: 'Palette',
  unevenSurface: 'Uneven Surface',
  outline: 'Outline',
};

const TRAIT_VALUES = {
  waveCount: ['Low', 'Medium', 'High'],
  turbulence: ['Low', 'Medium', 'High'],
  palette: STAIRWAVES_PALETTE_NAMES,
  unevenSurface: ['FALSE', 'TRUE'],
  outline: ['FALSE', 'TRUE'],
} as const satisfies Record<keyof StairwavesTraits, readonly string[]>;

export const STAIRWAVES_VALUE_LABELS: Record<string, string> = {
  Low: 'Low',
  Medium: 'Medium',
  High: 'High',
  FALSE: 'Off',
  TRUE: 'On',
  ...Object.fromEntries(STAIRWAVES_PALETTE_NAMES.map((name) => [name, name])),
};

export const EXPLORE_WEIGHTS: Record<keyof StairwavesTraits, Record<string, number>> = {
  waveCount: { Low: 1, Medium: 2, High: 1 },
  turbulence: { Low: 7, Medium: 7, High: 6 },
  palette: Object.fromEntries(STAIRWAVES_PALETTE_NAMES.map((name) => [name, 1])),
  unevenSurface: { FALSE: 1, TRUE: 1 },
  outline: { FALSE: 1, TRUE: 1 },
};

export const EXPLORE_TRAIT_META: Record<keyof StairwavesTraits, TraitSpec> = Object.fromEntries(
  STAIRWAVES_TRAIT_ORDER.map((key) => [
    key,
    {
      values: [...TRAIT_VALUES[key]],
      weightZero: Object.entries(EXPLORE_WEIGHTS[key])
        .filter(([, weight]) => weight === 0)
        .map(([value]) => value),
    },
  ]),
) as unknown as Record<keyof StairwavesTraits, TraitSpec>;

const DEFAULT_TRAITS: StairwavesTraits = {
  waveCount: 'Medium',
  turbulence: 'Medium',
  palette: 'Sand & Sea',
  unevenSurface: 'FALSE',
  outline: 'TRUE',
};

const ENTROPY_MODULUS = 2048;
const TRAIT_CARDINALITY = STAIRWAVES_TRAIT_ORDER.reduce(
  (product, key) => product * TRAIT_VALUES[key].length,
  1,
);

function traitIndex<K extends keyof StairwavesTraits>(key: K, value: string): number {
  const values = TRAIT_VALUES[key] as readonly string[];
  const index = values.indexOf(value);
  return index === -1 ? 0 : index;
}

export function encodeSeed(traits: StairwavesTraits, entropy: number): number {
  let encoded = 0;
  let multiplier = 1;
  for (const key of STAIRWAVES_TRAIT_ORDER) {
    encoded += traitIndex(key, traits[key]) * multiplier;
    multiplier *= TRAIT_VALUES[key].length;
  }
  encoded += (Math.max(0, Math.floor(entropy)) % ENTROPY_MODULUS) * multiplier;
  return encoded;
}

export function normalizeTraits(
  traits: ExploreTraitsState<StairwavesTraits>,
): ExploreTraitsState<StairwavesTraits> {
  const normalized = { ...traits };
  if (!STAIRWAVES_PALETTE_NAMES.includes(normalized.palette as StairwavesPaletteName)) {
    normalized.palette = DEFAULT_TRAITS.palette;
  }
  return normalized;
}

export function decodeSeed(seed: number): ExploreTraitsState<StairwavesTraits> {
  let cursor = Math.max(0, Math.floor(seed));
  const decoded = {} as Record<keyof StairwavesTraits, string>;
  for (const key of STAIRWAVES_TRAIT_ORDER) {
    const values = TRAIT_VALUES[key];
    decoded[key] = values[cursor % values.length] ?? DEFAULT_TRAITS[key];
    cursor = Math.floor(cursor / values.length);
  }
  return normalizeTraits({
    ...(decoded as unknown as StairwavesTraits),
    entropy: cursor % ENTROPY_MODULUS,
    version: 0,
  });
}

export function replaceEntropy(seed: number, entropy: number): number {
  const traitPart = Math.max(0, Math.floor(seed)) % TRAIT_CARDINALITY;
  return traitPart + (Math.max(0, Math.floor(entropy)) % ENTROPY_MODULUS) * TRAIT_CARDINALITY;
}

function domainSeed(domain: string, entropy: number, values: readonly string[]): number {
  return deriveSeed(entropy, `stairwaves.${domain}:${values.join('|')}`);
}

function targetWaveCount(label: StairwavesWaveCount, rng: RandomStream): number {
  if (label === 'Low') return rng.int(6, 7);
  if (label === 'Medium') return rng.int(8, 13);
  return rng.int(15, 21);
}

function controlPointCount(label: StairwavesTurbulence, rng: RandomStream): number {
  if (label === 'Low') return rng.int(1, 3);
  if (label === 'Medium') return rng.int(3, 4);
  return rng.int(4, 6);
}

function outlineWeight(label: StairwavesWaveCount, rng: RandomStream): number {
  if (label === 'Low') return rng.int(15, 19);
  if (label === 'Medium') return rng.int(8, 11);
  return rng.int(4, 5);
}

export function traitsToParams(
  traits: StairwavesTraits & { entropy: number },
): Partial<StairwavesParams> {
  const normalizedTraits = normalizeTraits({ ...traits, version: 0 });
  const exploreSeed = encodeSeed(normalizedTraits, normalizedTraits.entropy);
  const seeds = {
    structure: domainSeed('structure', normalizedTraits.entropy, [normalizedTraits.waveCount]),
    contour: domainSeed('contour', normalizedTraits.entropy, [
      normalizedTraits.waveCount,
      normalizedTraits.turbulence,
    ]),
    palette: domainSeed('palette', normalizedTraits.entropy, [normalizedTraits.palette]),
    outline: domainSeed('outline', normalizedTraits.entropy, [
      normalizedTraits.waveCount,
      normalizedTraits.outline,
    ]),
    surface: domainSeed('surface', normalizedTraits.entropy, [
      normalizedTraits.waveCount,
      normalizedTraits.unevenSurface,
    ]),
    material: domainSeed('material', normalizedTraits.entropy, []),
  };

  const params = createDefaultStairwavesDomains(seeds.structure);
  const structureRng = createRandomRoot(seeds.structure, { algorithm: 'stairwaves.structure' })
    .stream('explore-defaults');
  const contourRng = createRandomRoot(seeds.contour, { algorithm: 'stairwaves.contour' })
    .stream('explore-defaults');
  const outlineRng = createRandomRoot(seeds.outline, { algorithm: 'stairwaves.outline' })
    .stream('explore-defaults');
  const paletteRng = createRandomRoot(seeds.palette, { algorithm: 'stairwaves.palette' })
    .stream('explore-defaults');

  params.exploreSeed = exploreSeed;
  params.structure.seed = seeds.structure;
  params.contour.seed = seeds.contour;
  params.palette.seed = seeds.palette;
  params.outline.seed = seeds.outline;
  params.surface.seed = seeds.surface;
  params.material.seed = seeds.material;

  params.structure.waveCount = normalizedTraits.waveCount;
  params.structure.targetWaveCount = targetWaveCount(normalizedTraits.waveCount, structureRng);
  if (normalizedTraits.palette === 'Sand & Sea') {
    params.structure.targetWaveCount =
      normalizedTraits.waveCount === 'Low' ? 6 : normalizedTraits.waveCount === 'Medium' ? 8 : 16;
  }
  params.contour.turbulence = normalizedTraits.turbulence;
  params.contour.controlPointCount = controlPointCount(normalizedTraits.turbulence, contourRng);
  params.contour.noiseAmplitude =
    normalizedTraits.turbulence === 'Low' ? 0.82 : normalizedTraits.turbulence === 'Medium' ? 1 : 1.18;
  params.palette.activePaletteName = normalizedTraits.palette;
  params.palette.sequenceOffset = paletteRng.int(0, 4);
  params.outline.enabled = normalizedTraits.outline === 'TRUE';
  params.outline.weight = params.outline.enabled ? outlineWeight(normalizedTraits.waveCount, outlineRng) : 0;
  params.surface.unevenSurface =
    normalizedTraits.unevenSurface === 'TRUE' &&
    normalizedTraits.waveCount !== 'Low' &&
    !(normalizedTraits.waveCount === 'Medium' && params.outline.enabled && params.outline.weight >= 10)
      ? 'TRUE'
      : 'FALSE';
  params.surface.shadowDepth =
    normalizedTraits.waveCount === 'Low' && params.surface.unevenSurface === 'TRUE' ? 120 : 250;

  return params;
}

export function randomTraits(
  lockedTraits: Set<string>,
  currentTraits: StairwavesTraits,
  rng = createRandomRoot(Date.now(), { algorithm: 'stairwaves-ui' }).stream('random-traits'),
): StairwavesTraits {
  const result = { ...DEFAULT_TRAITS, ...currentTraits };
  for (const key of STAIRWAVES_TRAIT_ORDER) {
    if (lockedTraits.has(key)) continue;
    const pool: string[] = [];
    for (const value of TRAIT_VALUES[key]) {
      const weight = EXPLORE_WEIGHTS[key][value] ?? 0;
      for (let index = 0; index < weight; index += 1) pool.push(value);
    }
    if (pool.length > 0) {
      (result as Record<keyof StairwavesTraits, string>)[key] = rng.choice(pool);
    }
  }
  const normalized = normalizeTraits({ ...result, entropy: 0, version: 0 });
  return {
    waveCount: normalized.waveCount,
    turbulence: normalized.turbulence,
    palette: normalized.palette,
    unevenSurface: normalized.unevenSurface,
    outline: normalized.outline,
  };
}

export const stairwavesExploreSpec: ExploreSpec<StairwavesParams, StairwavesTraits> = {
  encodeSeed,
  decodeSeed,
  traitsToParams,
  weights: EXPLORE_WEIGHTS,
  traitMeta: EXPLORE_TRAIT_META,
  randomTraits,
  normalizeTraits,
};
