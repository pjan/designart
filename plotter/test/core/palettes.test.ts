import { describe, it, expect } from 'vitest';
import { getPalette, getAllPalettes, weightedColorPick } from '../../src/lib/core/palettes.ts';
import { createRng } from '../../src/lib/core/rng.ts';

const HEX_PATTERN = /^#[0-9a-fA-F]{6}$/;

describe('getPalette', () => {
  it('returns the luxe palette for key "luxe"', () => {
    const p = getPalette('luxe');
    expect(p.key).toBe('luxe');
    expect(p.name).toBe('Luxe');
  });

  it('returns the default (luxe) palette for an unknown key', () => {
    const p = getPalette('does-not-exist');
    expect(p.key).toBe('luxe');
  });

  it('returns a palette with at least one color for every known key', () => {
    const all = getAllPalettes();
    for (const palette of all) {
      expect(palette.colors.length).toBeGreaterThan(0);
    }
  });

  it('every palette color has a positive weight', () => {
    const all = getAllPalettes();
    for (const palette of all) {
      for (const color of palette.colors) {
        expect(color.weight).toBeGreaterThan(0);
      }
    }
  });

  it('every palette color hex is a valid 6-digit hex string', () => {
    const all = getAllPalettes();
    for (const palette of all) {
      for (const color of palette.colors) {
        expect(color.hex).toMatch(HEX_PATTERN);
      }
    }
  });

  it('every palette has a non-empty name', () => {
    const all = getAllPalettes();
    for (const palette of all) {
      expect(palette.name.length).toBeGreaterThan(0);
    }
  });

  it('every palette has a valid background hex', () => {
    const all = getAllPalettes();
    for (const palette of all) {
      expect(palette.background).toMatch(HEX_PATTERN);
    }
  });
});

describe('getAllPalettes', () => {
  it('returns at least 10 palettes', () => {
    expect(getAllPalettes().length).toBeGreaterThanOrEqual(10);
  });

  it('returns palettes with unique keys', () => {
    const all = getAllPalettes();
    const keys = all.map((p) => p.key);
    expect(new Set(keys).size).toBe(keys.length);
  });
});

describe('weightedColorPick', () => {
  it('returns a valid hex color string', () => {
    const rng = createRng(42);
    const palette = getPalette('luxe');
    const color = weightedColorPick(palette, rng);
    expect(color).toMatch(HEX_PATTERN);
  });

  it('always returns the only color when palette has one color', () => {
    const rng = createRng(1);
    const singleColor = {
      key: 'test',
      name: 'Test',
      background: '#ffffff',
      colors: [{ hex: '#aabbcc', weight: 1 }],
    };
    for (let i = 0; i < 20; i++) {
      expect(weightedColorPick(singleColor, rng)).toBe('#aabbcc');
    }
  });

  it('respects weight distribution over many samples', () => {
    const rng = createRng(42);
    const palette = {
      key: 'test',
      name: 'Test',
      background: '#ffffff',
      colors: [
        { hex: '#000000', weight: 9 },
        { hex: '#ffffff', weight: 1 },
      ],
    };
    let heavy = 0;
    const samples = 2000;
    for (let i = 0; i < samples; i++) {
      if (weightedColorPick(palette, rng) === '#000000') heavy++;
    }
    // 90% weight — expect between 85% and 95%
    expect(heavy / samples).toBeGreaterThan(0.85);
    expect(heavy / samples).toBeLessThan(0.95);
  });

  it('is deterministic: same rng seed produces the same sequence', () => {
    const palette = getPalette('luxe');
    const seq1 = Array.from({ length: 10 }, () => weightedColorPick(palette, createRng(7)));
    const seq2 = Array.from({ length: 10 }, () => weightedColorPick(palette, createRng(7)));
    expect(seq1).toEqual(seq2);
  });
});
