import type { HexColor } from './types.ts';
import type { PaletteCatalogEntry, PaletteCatalog } from './color-ext-types.ts';

export function definePaletteCatalog(
  entries: readonly PaletteCatalogEntry[],
): PaletteCatalog {
  const ids = new Set<string>();
  for (const entry of entries) {
    if (ids.has(entry.id)) {
      throw new Error(`Duplicate palette catalog entry id: "${entry.id}"`);
    }
    ids.add(entry.id);
  }
  return { entries };
}

export function expandRepeatedSwatches(
  swatches: readonly HexColor[],
): readonly { readonly color: HexColor; readonly weight: number }[] {
  const counts = new Map<HexColor, number>();
  for (const swatch of swatches) {
    counts.set(swatch, (counts.get(swatch) ?? 0) + 1);
  }
  return Array.from(counts.entries()).map(([color, weight]) => ({ color, weight }));
}
