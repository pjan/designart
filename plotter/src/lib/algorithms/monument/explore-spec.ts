import type { ExploreSpec, ExploreTraitsState, TraitSpec } from '$algorithms/types.ts';
import { createRandomRoot, deriveSeed, type RandomStream } from '$lib/random';
import {
  createDefaultMonumentDomains,
  MONUMENT_COLOR_PLACEMENTS,
  MONUMENT_CONSTRUCTIONS,
  MONUMENT_ORIENTATIONS,
  MONUMENT_OUTLINE_MODES,
  MONUMENT_PROCESS_MODES,
  MONUMENT_SURFACES,
  type MonumentColorPlacement,
  type MonumentConstruction,
  type MonumentOrientation,
  type MonumentOutlineMode,
  type MonumentParams,
  type MonumentProcessMode,
  type MonumentSurface,
} from './params.ts';
import { MONUMENT_TRIBUTE_TITLES, type MonumentTributeTitle } from './palettes.ts';

export interface MonumentTraits {
  tribute: MonumentTributeTitle | string;
  orientation: MonumentOrientation;
  construction: MonumentConstruction;
  process: MonumentProcessMode;
  colorPlacement: MonumentColorPlacement;
  outline: MonumentOutlineMode;
  surface: MonumentSurface;
}

export const MONUMENT_TRAIT_ORDER: (keyof MonumentTraits)[] = [
  'tribute',
  'orientation',
  'construction',
  'process',
  'colorPlacement',
  'outline',
  'surface',
];

export const MONUMENT_TRAIT_LABELS: Record<keyof MonumentTraits, string> = {
  tribute: 'Tribute',
  orientation: 'Orientation',
  construction: 'Construction',
  process: 'Process',
  colorPlacement: 'Color placement',
  outline: 'Outline',
  surface: 'Surface',
};

const TRAIT_VALUES = {
  tribute: MONUMENT_TRIBUTE_TITLES,
  orientation: MONUMENT_ORIENTATIONS,
  construction: MONUMENT_CONSTRUCTIONS,
  process: MONUMENT_PROCESS_MODES,
  colorPlacement: MONUMENT_COLOR_PLACEMENTS,
  outline: MONUMENT_OUTLINE_MODES,
  surface: MONUMENT_SURFACES,
} as const satisfies Record<keyof MonumentTraits, readonly string[]>;

export const MONUMENT_VALUE_LABELS: Record<string, string> = {
  Vertical: 'Vertical',
  Horizontal: 'Horizontal',
  Continuous: 'Continuous',
  Gapped: 'Gapped',
  Merged: 'Merged',
  Alternating: 'Alternating',
  Symmetric: 'Symmetric',
  Plain: 'Plain',
  Endcaps: 'Endcaps',
  Subdivision: 'Subdivision',
  'By size': 'By size',
  Consecutive: 'Consecutive',
  Scattered: 'Scattered',
  Full: 'Full',
  Partial: 'Partial',
  Light: 'Light',
  Source: 'Source',
  Worked: 'Worked',
  ...Object.fromEntries(MONUMENT_TRIBUTE_TITLES.map((title) => [title, title])),
};

export const EXPLORE_WEIGHTS: Record<keyof MonumentTraits, Record<string, number>> = {
  tribute: Object.fromEntries(MONUMENT_TRIBUTE_TITLES.map((title) => [title, 1])),
  orientation: { Vertical: 3, Horizontal: 2 },
  construction: { Continuous: 2, Gapped: 2, Merged: 2, Alternating: 1, Symmetric: 1 },
  process: { Plain: 25, Endcaps: 45, Subdivision: 30 },
  colorPlacement: { 'By size': 45, Consecutive: 45, Scattered: 10 },
  outline: { Full: 3, Partial: 2 },
  surface: { Light: 1, Source: 3, Worked: 1 },
};

export const EXPLORE_TRAIT_META: Record<keyof MonumentTraits, TraitSpec> = Object.fromEntries(
  MONUMENT_TRAIT_ORDER.map((key) => [
    key,
    {
      values: [...TRAIT_VALUES[key]],
      weightZero: Object.entries(EXPLORE_WEIGHTS[key])
        .filter(([, weight]) => weight === 0)
        .map(([value]) => value),
    },
  ]),
) as unknown as Record<keyof MonumentTraits, TraitSpec>;

const DEFAULT_TRAITS: MonumentTraits = {
  tribute: 'Fidenza',
  orientation: 'Vertical',
  construction: 'Continuous',
  process: 'Endcaps',
  colorPlacement: 'By size',
  outline: 'Full',
  surface: 'Source',
};

const ENTROPY_MODULUS = 2048;
const TRAIT_CARDINALITY = MONUMENT_TRAIT_ORDER.reduce(
  (product, key) => product * TRAIT_VALUES[key].length,
  1,
);

function traitIndex<K extends keyof MonumentTraits>(key: K, value: string): number {
  const values = TRAIT_VALUES[key] as readonly string[];
  const index = values.indexOf(value);
  return index === -1 ? 0 : index;
}

export function encodeSeed(traits: MonumentTraits, entropy: number): number {
  let encoded = 0;
  let multiplier = 1;
  for (const key of MONUMENT_TRAIT_ORDER) {
    encoded += traitIndex(key, traits[key]) * multiplier;
    multiplier *= TRAIT_VALUES[key].length;
  }
  encoded += (Math.max(0, Math.floor(entropy)) % ENTROPY_MODULUS) * multiplier;
  return encoded;
}

export function decodeSeed(seed: number): ExploreTraitsState<MonumentTraits> {
  let cursor = Math.max(0, Math.floor(seed));
  const decoded = {} as Record<keyof MonumentTraits, string>;
  for (const key of MONUMENT_TRAIT_ORDER) {
    const values = TRAIT_VALUES[key];
    decoded[key] = values[cursor % values.length] ?? DEFAULT_TRAITS[key];
    cursor = Math.floor(cursor / values.length);
  }
  return normalizeTraits({
    ...(decoded as unknown as MonumentTraits),
    entropy: cursor % ENTROPY_MODULUS,
    version: 0,
  });
}

export function replaceEntropy(seed: number, entropy: number): number {
  const traitPart = Math.max(0, Math.floor(seed)) % TRAIT_CARDINALITY;
  return traitPart + (Math.max(0, Math.floor(entropy)) % ENTROPY_MODULUS) * TRAIT_CARDINALITY;
}

export function normalizeTraits(
  traits: ExploreTraitsState<MonumentTraits>,
): ExploreTraitsState<MonumentTraits> {
  const normalized = { ...traits };
  if (!MONUMENT_TRIBUTE_TITLES.includes(normalized.tribute as MonumentTributeTitle)) {
    normalized.tribute = DEFAULT_TRAITS.tribute;
  }
  return normalized;
}

function domainSeed(domain: string, entropy: number, values: readonly string[]): number {
  return deriveSeed(entropy, `monument.${domain}:${values.join('|')}`);
}

function rectangleCount(orientation: MonumentOrientation, construction: MonumentConstruction, rng: RandomStream): number {
  const min = construction === 'Alternating' ? 7 : 5;
  const max = orientation === 'Horizontal' ? 12 : 18;
  let count = rng.int(min, max);
  if (construction === 'Alternating' && count % 2 === 0) count += count < max ? 1 : -1;
  if (construction === 'Symmetric' && count < 7) count = 7;
  return count;
}

export function surfaceDefaults(surface: MonumentSurface): {
  pencilDensityScale: number;
  paintStrokeCount: number;
  outlineDensityScale: number;
} {
  if (surface === 'Light') {
    return { pencilDensityScale: 0.55, paintStrokeCount: 5, outlineDensityScale: 0.5 };
  }
  if (surface === 'Worked') {
    return { pencilDensityScale: 1.35, paintStrokeCount: 12, outlineDensityScale: 1.35 };
  }
  return { pencilDensityScale: 1, paintStrokeCount: 8, outlineDensityScale: 1 };
}

export function traitsToParams(
  traits: MonumentTraits & { entropy: number },
): Partial<MonumentParams> {
  const normalized = normalizeTraits({ ...traits, version: 0 });
  const exploreSeed = encodeSeed(normalized, normalized.entropy);
  const seeds = {
    structure: domainSeed('structure', normalized.entropy, [
      normalized.orientation,
      normalized.construction,
      normalized.process,
    ]),
    process: domainSeed('process', normalized.entropy, [
      normalized.orientation,
      normalized.construction,
      normalized.process,
    ]),
    palette: domainSeed('palette', normalized.entropy, [normalized.tribute]),
    colorPlacement: domainSeed('colorPlacement', normalized.entropy, [normalized.colorPlacement]),
    outline: domainSeed('outline', normalized.entropy, [normalized.outline]),
    surface: domainSeed('surface', normalized.entropy, [normalized.surface]),
  };

  const params = createDefaultMonumentDomains(seeds.structure);
  const structureRng = createRandomRoot(seeds.structure, { algorithm: 'monument.structure' })
    .stream('explore-defaults');
  const processRng = createRandomRoot(seeds.process, { algorithm: 'monument.process' })
    .stream('explore-defaults');
  const paletteRng = createRandomRoot(seeds.palette, { algorithm: 'monument.palette' })
    .stream('explore-defaults');
  const surface = surfaceDefaults(normalized.surface);

  params.exploreSeed = exploreSeed;
  params.structure.seed = seeds.structure;
  params.process.seed = seeds.process;
  params.palette.seed = seeds.palette;
  params.colorPlacement.seed = seeds.colorPlacement;
  params.outline.seed = seeds.outline;
  params.surface.seed = seeds.surface;

  params.structure.orientation = normalized.orientation;
  params.structure.construction = normalized.construction;
  params.structure.rectangleCount = rectangleCount(normalized.orientation, normalized.construction, structureRng);
  params.structure.thickness = structureRng.int(1, 3);
  params.structure.extension = structureRng.choice([0.5, 0.5, 1]);
  params.structure.rotated180 = structureRng.bool(0.5);

  params.process.mode = normalized.process;
  params.process.doublecap = normalized.construction === 'Symmetric' || processRng.bool(0.3);
  params.process.capSize = processRng.int(1, normalized.orientation === 'Horizontal' ? 6 : 4);

  params.palette.tributeTitle = normalized.tribute;
  params.palette.paletteSize = paletteRng.int(5, 8);
  params.colorPlacement.mode = normalized.colorPlacement;
  params.outline.mode = normalized.outline;
  params.surface.surface = normalized.surface;
  params.surface.pencilDensityScale = surface.pencilDensityScale;
  params.surface.paintStrokeCount = surface.paintStrokeCount;
  params.surface.outlineDensityScale = surface.outlineDensityScale;

  return params;
}

export function randomTraits(
  lockedTraits: Set<string>,
  currentTraits: MonumentTraits,
  rng = createRandomRoot(Date.now(), { algorithm: 'monument-ui' }).stream('random-traits'),
): MonumentTraits {
  const result = { ...DEFAULT_TRAITS, ...currentTraits };
  for (const key of MONUMENT_TRAIT_ORDER) {
    if (lockedTraits.has(key)) continue;
    const pool: string[] = [];
    for (const value of TRAIT_VALUES[key]) {
      const weight = EXPLORE_WEIGHTS[key][value] ?? 0;
      for (let index = 0; index < weight; index += 1) pool.push(value);
    }
    if (pool.length > 0) {
      (result as Record<keyof MonumentTraits, string>)[key] = rng.choice(pool);
    }
  }
  const normalized = normalizeTraits({ ...result, entropy: 0, version: 0 });
  return {
    tribute: normalized.tribute,
    orientation: normalized.orientation,
    construction: normalized.construction,
    process: normalized.process,
    colorPlacement: normalized.colorPlacement,
    outline: normalized.outline,
    surface: normalized.surface,
  };
}

export const monumentExploreSpec: ExploreSpec<MonumentParams, MonumentTraits> = {
  encodeSeed,
  decodeSeed,
  traitsToParams,
  weights: EXPLORE_WEIGHTS,
  traitMeta: EXPLORE_TRAIT_META,
  randomTraits,
  normalizeTraits,
};
