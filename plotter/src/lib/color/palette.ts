import type { RandomStream, WeightedEntry } from '$lib/random';
import { brightestIndex, lightnessStdDev } from './metrics.ts';
import { resolvePaletteRoles } from './roles.ts';
import type { HexColor, PaletteDefinition, PaletteRoleMap, PaletteVariantConfig } from './types.ts';

export { resolvePaletteRoles };

export function uniqueColors<TColor>(colors: readonly TColor[]): TColor[] {
  return [...new Set(colors)];
}

export function normalizePalette<TColor>(definition: PaletteDefinition<TColor>): PaletteDefinition<TColor> {
  return {
    ...definition,
    colors: definition.colors.filter((entry) => entry.weight > 0),
  };
}

export function pickWeightedColor<TColor>(entries: readonly WeightedEntry<TColor>[], rng: RandomStream): TColor {
  return rng.weighted(entries);
}

export function pickWeightedPalette<TPalette extends PaletteDefinition>(
  palettes: readonly WeightedEntry<TPalette>[],
  rng: RandomStream,
): TPalette {
  return rng.weighted(palettes);
}

export function pickColorsWithoutReplacement<TColor>(
  colors: readonly TColor[],
  count: number,
  rng: RandomStream,
): TColor[] {
  const pool = [...colors];
  const picked: TColor[] = [];
  const target = Math.max(0, Math.min(count, pool.length));
  for (let index = 0; index < target; index++) {
    const pick = rng.int(0, pool.length - 1);
    const color = pool.splice(pick, 1)[0];
    if (color !== undefined) picked.push(color);
  }
  return picked;
}

export function extractRoleColors<TColor>(roles: PaletteRoleMap<TColor>): TColor[] {
  const colors: TColor[] = [];
  for (const value of Object.values(roles)) {
    if (Array.isArray(value)) colors.push(...(value as readonly TColor[]));
    else if (value !== undefined) colors.push(value as TColor);
  }
  return colors;
}

export function buildPaletteVariant(
  definition: PaletteDefinition<HexColor>,
  config: PaletteVariantConfig,
  rng: RandomStream,
): readonly HexColor[] {
  const authored = uniqueColors([
    ...definition.colors.map((entry) => entry.value),
    ...extractRoleColors(resolvePaletteRoles(definition)),
  ]);
  if (authored.length === 0 || config.count <= 0) return [];

  const pool = [...authored];
  const picked: HexColor[] = [];
  const firstIndex = brightestIndex(pool);
  if (firstIndex >= 0) {
    const first = pool.splice(firstIndex, 1)[0];
    if (first) picked.push(first);
  }

  while (picked.length < config.count && pool.length > 0) {
    const index = rng.int(0, pool.length - 1);
    const color = pool.splice(index, 1)[0];
    if (color) picked.push(color);
  }

  if (picked.length > 3 && lightnessStdDev(picked) < 0.05 && authored.length > picked.length) {
    return pickColorsWithoutReplacement(authored, config.count, rng);
  }

  return picked;
}
