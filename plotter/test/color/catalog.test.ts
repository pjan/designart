import { describe, it, expect } from 'vitest';
import { definePaletteCatalog, expandRepeatedSwatches } from '$lib/color';
import type { HexColor } from '$lib/color';
import type { PaletteCatalogEntry } from '$lib/color';

describe('definePaletteCatalog', () => {
  it('creates a catalog from valid entries', () => {
    const entries: PaletteCatalogEntry[] = [
      { id: 'warm', name: 'Warm Palette', swatches: ['#ff0000' as HexColor, '#ff6600' as HexColor] },
      { id: 'cool', name: 'Cool Palette', swatches: ['#0000ff' as HexColor, '#0066ff' as HexColor] },
    ];
    const catalog = definePaletteCatalog(entries);
    expect(catalog.entries).toHaveLength(2);
    expect(catalog.entries[0]!.id).toBe('warm');
    expect(catalog.entries[1]!.id).toBe('cool');
  });

  it('rejects duplicate IDs', () => {
    const entries: PaletteCatalogEntry[] = [
      { id: 'dup', name: 'First', swatches: ['#ff0000' as HexColor] },
      { id: 'dup', name: 'Second', swatches: ['#0000ff' as HexColor] },
    ];
    expect(() => definePaletteCatalog(entries)).toThrow(/[Dd]uplicate/);
  });

  it('accepts empty entries array', () => {
    const catalog = definePaletteCatalog([]);
    expect(catalog.entries).toHaveLength(0);
  });

  it('preserves optional fields', () => {
    const entry: PaletteCatalogEntry = {
      id: 'test',
      name: 'Test',
      source: 'test-source',
      license: 'MIT',
      tags: ['warm', 'bold'],
      weight: 2,
      swatches: ['#ff0000' as HexColor],
    };
    const catalog = definePaletteCatalog([entry]);
    expect(catalog.entries[0]!.source).toBe('test-source');
    expect(catalog.entries[0]!.tags).toEqual(['warm', 'bold']);
  });
});

describe('expandRepeatedSwatches', () => {
  it('collapses repeated swatches into weights', () => {
    const swatches: HexColor[] = [
      '#ff0000' as HexColor,
      '#ff0000' as HexColor,
      '#00ff00' as HexColor,
      '#ff0000' as HexColor,
    ];
    const result = expandRepeatedSwatches(swatches);
    expect(result).toHaveLength(2);

    const red = result.find((e) => e.color === '#ff0000');
    const green = result.find((e) => e.color === '#00ff00');
    expect(red).toBeDefined();
    expect(red!.weight).toBe(3);
    expect(green).toBeDefined();
    expect(green!.weight).toBe(1);
  });

  it('handles unique swatches with weight 1 each', () => {
    const swatches: HexColor[] = ['#ff0000' as HexColor, '#00ff00' as HexColor, '#0000ff' as HexColor];
    const result = expandRepeatedSwatches(swatches);
    expect(result).toHaveLength(3);
    for (const entry of result) {
      expect(entry.weight).toBe(1);
    }
  });

  it('handles empty input', () => {
    const result = expandRepeatedSwatches([]);
    expect(result).toHaveLength(0);
  });

  it('handles single swatch', () => {
    const result = expandRepeatedSwatches(['#aabbcc' as HexColor]);
    expect(result).toHaveLength(1);
    expect(result[0]!.color).toBe('#aabbcc');
    expect(result[0]!.weight).toBe(1);
  });
});
