/**
 * Tests for chart rendering with empty/partial data.
 * Covers the gray hue case (no chromatic data for hue chart)
 * and the zero-hues case (no chromatic rows for level charts).
 */

import { describe, it, expect } from 'vitest';

describe('chart data edge cases', () => {
  // Mirrors the filteredHueData logic from ChartColumn.svelte

  function filterHueValues(
    colors: Array<{ hex: string; L: number; C: number; H: number }>,
    isHue: boolean,
  ) {
    if (!isHue) {
      return {
        values: colors.map((c) => c.H),
        hex: colors.map((c) => c.hex),
        indexMap: null,
      };
    }
    const hueAngleVals = colors.map((c) => (c.C > 0.005 ? c.H : null));
    const fv: number[] = [],
      fh: string[] = [],
      fi: number[] = [];
    hueAngleVals.forEach((h, i) => {
      if (h !== null) {
        fv.push(h);
        fh.push(colors[i]!.hex);
        fi.push(i);
      }
    });
    return {
      values: fv,
      hex: fh,
      indexMap: fi.length !== colors.length ? fi : null,
      labelValues: hueAngleVals,
    };
  }

  it('gray hue-detail: all values filtered out (C=0)', () => {
    const grayColors = [
      { hex: '#f5f5f5', L: 0.96, C: 0, H: 0 },
      { hex: '#888888', L: 0.6, C: 0, H: 0 },
      { hex: '#1a1a1a', L: 0.15, C: 0, H: 0 },
    ];
    const result = filterHueValues(grayColors, true);
    expect(result.values.length).toBe(0);
    expect(result.hex.length).toBe(0);
    expect(result.labelValues!.every((v: number | null) => v === null)).toBe(true);
  });

  it('chromatic hue-detail: all values present', () => {
    const blueColors = [
      { hex: '#dbeafe', L: 0.92, C: 0.03, H: 250 },
      { hex: '#3b82f6', L: 0.62, C: 0.18, H: 260 },
      { hex: '#1e3a5f', L: 0.3, C: 0.08, H: 255 },
    ];
    const result = filterHueValues(blueColors, true);
    expect(result.values.length).toBe(3);
    expect(result.indexMap).toBe(null); // no filtering needed
  });

  it('partially chromatic hue-detail: some values filtered', () => {
    const mixedColors = [
      { hex: '#dbeafe', L: 0.92, C: 0.03, H: 250 },
      { hex: '#888888', L: 0.6, C: 0.001, H: 0 }, // nearly achromatic
      { hex: '#1e3a5f', L: 0.3, C: 0.08, H: 255 },
    ];
    const result = filterHueValues(mixedColors, true);
    expect(result.values.length).toBe(2);
    expect(result.indexMap).toEqual([0, 2]); // skipped index 1
  });

  it('level-detail: no filtering, all hues included', () => {
    const levelColors = [
      { hex: '#ef4444', L: 0.62, C: 0.2, H: 25 },
      { hex: '#3b82f6', L: 0.62, C: 0.18, H: 250 },
    ];
    const result = filterHueValues(levelColors, false);
    expect(result.values.length).toBe(2);
    expect(result.indexMap).toBe(null);
  });

  it('empty colors array produces empty result', () => {
    const result = filterHueValues([], true);
    expect(result.values.length).toBe(0);
    expect(result.hex.length).toBe(0);
  });
});

describe('level-detail with varying hue count', () => {
  // Mirrors the chromaRows filtering from ChartColumn.svelte

  function getLevelDetailData(
    rows: Array<{ name: string; hue: number | null; colors: Array<{ hex: string }> }>,
    levelIndex: number,
  ) {
    const chromaRows = rows.filter((r) => r.hue !== null);
    return {
      n: chromaRows.length,
      colors: chromaRows.map((r) => r.colors[levelIndex]),
      hues: chromaRows.map((r) => r.hue),
      rowIndices: chromaRows.map((r) => rows.indexOf(r)),
    };
  }

  it('with 0 chromatic hues, n=0', () => {
    const rows = [{ name: 'Gray', hue: null, colors: [{ hex: '#888' }] }];
    const data = getLevelDetailData(rows, 0);
    expect(data.n).toBe(0);
    expect(data.colors.length).toBe(0);
  });

  it('with 1 chromatic hue, n=1', () => {
    const rows = [
      { name: 'Gray', hue: null, colors: [{ hex: '#888' }] },
      { name: 'Red', hue: 25, colors: [{ hex: '#f00' }] },
    ];
    const data = getLevelDetailData(rows, 0);
    expect(data.n).toBe(1);
    expect(data.rowIndices).toEqual([1]);
  });

  it('with 3 chromatic hues, n=3', () => {
    const rows = [
      { name: 'Gray', hue: null, colors: [{ hex: '#888' }] },
      { name: 'Red', hue: 25, colors: [{ hex: '#f00' }] },
      { name: 'Blue', hue: 250, colors: [{ hex: '#00f' }] },
      { name: 'Green', hue: 145, colors: [{ hex: '#0f0' }] },
    ];
    const data = getLevelDetailData(rows, 0);
    expect(data.n).toBe(3);
    expect(data.hues).toEqual([25, 250, 145]);
    expect(data.rowIndices).toEqual([1, 2, 3]);
  });

  it('rowIndices correctly skip gray at index 0', () => {
    const rows = [
      { name: 'Gray', hue: null, colors: [{ hex: '#888' }] },
      { name: 'Blue', hue: 250, colors: [{ hex: '#00f' }] },
    ];
    const data = getLevelDetailData(rows, 0);
    expect(data.rowIndices[0]).toBe(1); // not 0
  });
});
