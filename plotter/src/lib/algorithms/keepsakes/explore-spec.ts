import type { ExploreSpec, ExploreTraitsState, TraitSpec } from '$algorithms/types.ts';
import { createRandomRoot, deriveSeed, type RandomStream } from '$lib/random';
import {
  createDefaultKeepsakesDomains,
  type KeepsakesCondition,
  type KeepsakesDensity,
  type KeepsakesDistribution,
  type KeepsakesEssence,
  type KeepsakesIntensity,
  type KeepsakesParams,
  type KeepsakesRadiation,
  type KeepsakesShape,
} from './params.ts';
import { KEEPSAKES_EXPLORE_PALETTE_NAMES } from './palettes.ts';
import { KEEPSAKES_RANDOM_STREAMS } from './random-streams.ts';

export interface KeepsakesTraits {
  shape: KeepsakesShape;
  density: KeepsakesDensity;
  essence: KeepsakesEssence;
  palette: string;
  condition: KeepsakesCondition;
  intensity: KeepsakesIntensity;
  radiation: KeepsakesRadiation;
  distribution: KeepsakesDistribution;
}

export const KEEPSAKES_TRAIT_ORDER: (keyof KeepsakesTraits)[] = [
  'shape',
  'density',
  'essence',
  'palette',
  'condition',
  'intensity',
  'radiation',
  'distribution',
];

export const KEEPSAKES_TRAIT_LABELS: Record<keyof KeepsakesTraits, string> = {
  shape: 'Shape',
  density: 'Density',
  essence: 'Essence',
  palette: 'Palette',
  condition: 'Condition',
  intensity: 'Intensity',
  radiation: 'Radiation',
  distribution: 'Distribution',
};

const TRAIT_VALUES = {
  shape: ['Block', 'Uncut', 'Pylon', 'Wedge', 'Cut', 'Orb', 'Sculpted'],
  density: ['Medium', 'High', 'Low'],
  essence: ['Banded', 'Warped', 'Axial', 'Compressed', 'Coaxial', 'Sheared'],
  palette: KEEPSAKES_EXPLORE_PALETTE_NAMES,
  condition: ['Chipped', 'Brittle', 'Solid'],
  intensity: ['High', 'Medium'],
  radiation: ['Directed', 'Erratic', 'Scattered', 'Polarized'],
  distribution: ['Layered', 'Encapsulated'],
} as const satisfies Record<keyof KeepsakesTraits, readonly string[]>;

export const KEEPSAKES_VALUE_LABELS: Record<string, string> = Object.fromEntries(
  Object.values(TRAIT_VALUES)
    .flat()
    .map((value) => [value, value]),
);

export const EXPLORE_WEIGHTS: Record<keyof KeepsakesTraits, Record<string, number>> = {
  shape: { Block: 6, Uncut: 3, Pylon: 2, Wedge: 2, Cut: 1, Orb: 1, Sculpted: 1 },
  density: { Medium: 7, High: 6, Low: 3 },
  essence: { Banded: 5, Warped: 4, Axial: 3, Compressed: 2, Coaxial: 1, Sheared: 1 },
  palette: Object.fromEntries(KEEPSAKES_EXPLORE_PALETTE_NAMES.map((name) => [name, 1])),
  condition: { Chipped: 11, Brittle: 4, Solid: 1 },
  intensity: { High: 15, Medium: 1 },
  radiation: { Directed: 5, Erratic: 5, Scattered: 4, Polarized: 2 },
  distribution: { Layered: 13, Encapsulated: 3 },
};

export const EXPLORE_TRAIT_META: Record<keyof KeepsakesTraits, TraitSpec> = Object.fromEntries(
  KEEPSAKES_TRAIT_ORDER.map((key) => [
    key,
    {
      values: [...TRAIT_VALUES[key]],
      weightZero: Object.entries(EXPLORE_WEIGHTS[key])
        .filter(([, weight]) => weight === 0)
        .map(([value]) => value),
    },
  ]),
) as unknown as Record<keyof KeepsakesTraits, TraitSpec>;

const DEFAULT_TRAITS: KeepsakesTraits = {
  shape: 'Block',
  density: 'Medium',
  essence: 'Banded',
  palette: 'Serenity',
  condition: 'Chipped',
  intensity: 'High',
  radiation: 'Scattered',
  distribution: 'Layered',
};

const ENTROPY_MODULUS = 2048;
const TRAIT_CARDINALITY = KEEPSAKES_TRAIT_ORDER.reduce(
  (product, key) => product * TRAIT_VALUES[key].length,
  1,
);

function traitIndex<K extends keyof KeepsakesTraits>(key: K, value: string): number {
  const values = TRAIT_VALUES[key] as readonly string[];
  const index = values.indexOf(value);
  return index === -1 ? 0 : index;
}

export function encodeSeed(traits: KeepsakesTraits, entropy: number): number {
  let encoded = 0;
  let multiplier = 1;
  for (const key of KEEPSAKES_TRAIT_ORDER) {
    encoded += traitIndex(key, traits[key]) * multiplier;
    multiplier *= TRAIT_VALUES[key].length;
  }
  encoded += (entropy % ENTROPY_MODULUS) * multiplier;
  return encoded;
}

export function decodeSeed(seed: number): ExploreTraitsState<KeepsakesTraits> {
  let cursor = Math.max(0, Math.floor(seed));
  const decoded = {} as Record<keyof KeepsakesTraits, string>;
  for (const key of KEEPSAKES_TRAIT_ORDER) {
    const values = TRAIT_VALUES[key];
    decoded[key] = values[cursor % values.length] ?? DEFAULT_TRAITS[key];
    cursor = Math.floor(cursor / values.length);
  }
  return normalizeTraits({
    ...(decoded as KeepsakesTraits),
    entropy: cursor % ENTROPY_MODULUS,
    version: 0,
  });
}

export function replaceEntropy(seed: number, entropy: number): number {
  const traitPart = Math.max(0, Math.floor(seed)) % TRAIT_CARDINALITY;
  return traitPart + (Math.max(0, Math.floor(entropy)) % ENTROPY_MODULUS) * TRAIT_CARDINALITY;
}

export function normalizeTraits(
  traits: ExploreTraitsState<KeepsakesTraits>,
): ExploreTraitsState<KeepsakesTraits> {
  const normalized = { ...traits };
  if (!KEEPSAKES_EXPLORE_PALETTE_NAMES.includes(normalized.palette)) {
    normalized.palette = DEFAULT_TRAITS.palette;
  }
  return normalized;
}

function mapEssence(value: KeepsakesEssence): Pick<KeepsakesParams['essence'], 'layerScale' | 'noiseAmount' | 'normalJitter'> {
  switch (value) {
    case 'Compressed':
      return { layerScale: 0.58, noiseAmount: 80, normalJitter: 0 };
    case 'Warped':
      return { layerScale: 1.1, noiseAmount: 200, normalJitter: 0.1 };
    case 'Axial':
      return { layerScale: 1, noiseAmount: 120, normalJitter: 0 };
    case 'Coaxial':
      return { layerScale: 0.75, noiseAmount: 400, normalJitter: 0 };
    case 'Sheared':
      return { layerScale: 0.9, noiseAmount: 400, normalJitter: 0.06 };
    default:
      return { layerScale: 1, noiseAmount: 120, normalJitter: 0 };
  }
}

function randomizeStructuralDefaults(params: ReturnType<typeof createDefaultKeepsakesDomains>, rng: RandomStream): void {
  params.structure.cameraRotateX = rng.float(25, 35);
  params.structure.cameraRotateY = rng.float(-55, -35);
  params.structure.cameraRotateZ = rng.percent(20) ? 0 : rng.float(-10, 10);
  params.structure.drawFromZPlane = rng.bool(0.5);
}

function domainSeed(
  domain: string,
  entropy: number,
  values: readonly string[],
): number {
  return deriveSeed(entropy, `keepsakes.${domain}:${values.join('|')}`);
}

export function traitsToParams(
  traits: KeepsakesTraits & { entropy: number },
): Partial<KeepsakesParams> {
  const normalizedTraits = normalizeTraits({ ...traits, version: 0 });
  const exploreSeed = encodeSeed(normalizedTraits, normalizedTraits.entropy);
  const seeds = {
    structure: domainSeed('structure', normalizedTraits.entropy, [normalizedTraits.shape]),
    condition: domainSeed('condition', normalizedTraits.entropy, [
      normalizedTraits.shape,
      normalizedTraits.condition,
    ]),
    essence: domainSeed('essence', normalizedTraits.entropy, [
      normalizedTraits.essence,
      normalizedTraits.distribution,
    ]),
    palette: domainSeed('palette', normalizedTraits.entropy, [normalizedTraits.palette]),
    residue: domainSeed('residue', normalizedTraits.entropy, [
      normalizedTraits.density,
      normalizedTraits.intensity,
      normalizedTraits.radiation,
    ]),
    material: domainSeed('material', normalizedTraits.entropy, []),
  };
  const params = createDefaultKeepsakesDomains(seeds.structure);
  const structureRng = createRandomRoot(seeds.structure, { algorithm: 'keepsakes.structure' })
    .stream(KEEPSAKES_RANDOM_STREAMS.structureExploreDefaults);
  const paletteRng = createRandomRoot(seeds.palette, { algorithm: 'keepsakes.palette' })
    .stream(KEEPSAKES_RANDOM_STREAMS.paletteExploreDefaults);

  params.exploreSeed = exploreSeed;
  params.structure.seed = seeds.structure;
  params.condition.seed = seeds.condition;
  params.essence.seed = seeds.essence;
  params.palette.seed = seeds.palette;
  params.residue.seed = seeds.residue;
  params.material.seed = seeds.material;

  randomizeStructuralDefaults(params, structureRng);

  params.structure.shape = normalizedTraits.shape;
  params.condition.mode = normalizedTraits.condition;
  params.condition.erosionThreshold = normalizedTraits.condition === 'Solid' ? 1 : 0.5;
  params.condition.excavationCount = normalizedTraits.shape === 'Orb' ? 1 : 0;
  params.essence.style = normalizedTraits.essence;
  params.essence.distribution = normalizedTraits.distribution;
  Object.assign(params.essence, mapEssence(normalizedTraits.essence));
  params.palette.activePaletteName = normalizedTraits.palette;
  params.palette.reverseAccents = paletteRng.bool(0.5);
  params.residue.density = normalizedTraits.density;
  params.residue.intensity = normalizedTraits.intensity;
  params.residue.radiation = normalizedTraits.radiation;

  return params;
}

export function randomTraits(
  lockedTraits: Set<string>,
  currentTraits: KeepsakesTraits,
  rng = createRandomRoot(Date.now(), { algorithm: 'keepsakes-ui' }).stream(KEEPSAKES_RANDOM_STREAMS.uiRandomTraits),
): KeepsakesTraits {
  const result = { ...currentTraits };
  for (const key of KEEPSAKES_TRAIT_ORDER) {
    if (lockedTraits.has(key)) continue;
    const entries = TRAIT_VALUES[key]
      .map((value) => ({ value, weight: EXPLORE_WEIGHTS[key][value] ?? 0 }))
      .filter((entry) => entry.weight > 0);
    if (entries.length > 0) {
      (result as Record<keyof KeepsakesTraits, string>)[key] = rng.weighted(entries);
    }
  }
  const normalized = normalizeTraits({ ...result, entropy: 0, version: 0 });
  return {
    shape: normalized.shape,
    density: normalized.density,
    essence: normalized.essence,
    palette: normalized.palette,
    condition: normalized.condition,
    intensity: normalized.intensity,
    radiation: normalized.radiation,
    distribution: normalized.distribution,
  };
}

export const keepsakesExploreSpec: ExploreSpec<KeepsakesParams, KeepsakesTraits> = {
  encodeSeed,
  decodeSeed,
  traitsToParams,
  weights: EXPLORE_WEIGHTS,
  traitMeta: EXPLORE_TRAIT_META,
  randomTraits,
  normalizeTraits,
};
