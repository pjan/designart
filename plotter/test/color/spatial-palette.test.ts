import { describe, it, expect } from 'vitest';
import { packedGridPalette, samplePaletteGrid } from '$lib/color';
import type { HexColor } from '$lib/color';

describe('packedGridPalette', () => {
  it('parses a hex string into a grid', () => {
    // 2x2 grid: red, green, blue, white
    const hex = 'ff0000 00ff00 0000ff ffffff';
    const grid = packedGridPalette(hex, 2, 2);
    expect(grid.columns).toBe(2);
    expect(grid.rows).toBe(2);
    expect(grid.colors).toHaveLength(4);
    expect(grid.colors[0]).toBe('#ff0000');
    expect(grid.colors[1]).toBe('#00ff00');
    expect(grid.colors[2]).toBe('#0000ff');
    expect(grid.colors[3]).toBe('#ffffff');
  });

  it('handles hex string without separators', () => {
    const hex = 'ff000000ff000000ffffff';
    const grid = packedGridPalette(hex, 2, 2);
    expect(grid.colors).toHaveLength(4);
    expect(grid.colors[0]).toBe('#ff0000');
    expect(grid.colors[1]).toBe('#00ff00');
  });

  it('handles hex string with # prefixes', () => {
    const hex = '#ff0000#00ff00#0000ff#ffffff';
    const grid = packedGridPalette(hex, 2, 2);
    expect(grid.colors).toHaveLength(4);
  });

  it('pads short hex values with zeros', () => {
    // Only enough for 1 full color, second will be padded
    const hex = 'ff0000';
    const grid = packedGridPalette(hex, 2, 1);
    expect(grid.colors).toHaveLength(2);
    expect(grid.colors[0]).toBe('#ff0000');
    // Second color padded from empty
    expect(grid.colors[1]).toBe('#000000');
  });
});

describe('samplePaletteGrid', () => {
  const grid = packedGridPalette('ff0000 00ff00 0000ff ffffff', 2, 2);

  describe('nearest interpolation', () => {
    it('samples top-left corner', () => {
      expect(samplePaletteGrid(grid, 0, 0, 'nearest')).toBe('#ff0000');
    });

    it('samples top-right corner', () => {
      expect(samplePaletteGrid(grid, 1, 0, 'nearest')).toBe('#00ff00');
    });

    it('samples bottom-left corner', () => {
      expect(samplePaletteGrid(grid, 0, 1, 'nearest')).toBe('#0000ff');
    });

    it('samples bottom-right corner', () => {
      expect(samplePaletteGrid(grid, 1, 1, 'nearest')).toBe('#ffffff');
    });
  });

  describe('bilinear interpolation', () => {
    it('returns corner color at exact corner', () => {
      const result = samplePaletteGrid(grid, 0, 0, 'bilinear');
      expect(result).toBe('#ff0000');
    });

    it('returns interpolated color at midpoint', () => {
      const result = samplePaletteGrid(grid, 0.5, 0.5, 'bilinear');
      // Midpoint of red, green, blue, white should be some grayish color
      expect(result).toMatch(/^#[0-9a-f]{6}$/);
      // It should not be any of the corner colors
      expect(result).not.toBe('#ff0000');
      expect(result).not.toBe('#00ff00');
      expect(result).not.toBe('#0000ff');
      expect(result).not.toBe('#ffffff');
    });

    it('returns corner color at bottom-right', () => {
      const result = samplePaletteGrid(grid, 1, 1, 'bilinear');
      expect(result).toBe('#ffffff');
    });
  });

  it('clamps u and v to [0, 1]', () => {
    // Values outside range should be clamped
    const resultNeg = samplePaletteGrid(grid, -0.5, -0.5, 'nearest');
    expect(resultNeg).toBe('#ff0000'); // top-left

    const resultOver = samplePaletteGrid(grid, 1.5, 1.5, 'nearest');
    expect(resultOver).toBe('#ffffff'); // bottom-right
  });

  it('returns fallback for empty palette', () => {
    const empty = { colors: [] as HexColor[], columns: 0, rows: 0 };
    expect(samplePaletteGrid(empty, 0.5, 0.5)).toBe('#000000');
  });
});
