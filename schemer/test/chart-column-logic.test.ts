/**
 * Tests for pure logic extracted from ChartColumn.svelte.
 * Covers: hue override resolution, drag index computation, drag state lookups.
 * Uses Vitest directly — no DOM or Svelte component rendering needed.
 */

import { describe, it, expect } from 'vitest';
import {
  resolveHueOverridesHue,
  resolveHueOverridesLevel,
  resolveDragIndices,
  resolveChromaDragH,
  resolveHueDragC,
} from '../src/lib/chart-column-logic.js';
import type { GeneratedCell, GeneratedRow, ColorOverrides } from '../src/lib/types.js';

// ── Helpers ──────────────────────────────────────────────────────────────────

function makeCell(L: number, C: number, H: number, i: number): GeneratedCell {
  return {
    index: i,
    label: (i + 1) * 100,
    L,
    C,
    H,
    srgb: [0, 0, 0],
    hex: '#000000',
    apcaY: 0,
  };
}

function makeRow(name: string, hue: number | null, cells: GeneratedCell[]): GeneratedRow {
  return { name, hue, colors: cells };
}

// A palette with 3 levels (indices 0,1,2) and 2 chromatic rows (palette rows 1,2)
function makeRows(): GeneratedRow[] {
  return [
    makeRow('Gray', null, [makeCell(0.9, 0, 0, 0), makeCell(0.5, 0, 0, 1), makeCell(0.1, 0, 0, 2)]),
    makeRow('Blue', 250, [
      makeCell(0.85, 0.08, 250, 0),
      makeCell(0.5, 0.15, 250, 1),
      makeCell(0.2, 0.1, 250, 2),
    ]),
    makeRow('Red', 25, [
      makeCell(0.85, 0.07, 25, 0),
      makeCell(0.5, 0.14, 25, 1),
      makeCell(0.2, 0.09, 25, 2),
    ]),
  ];
}

// ── resolveHueOverridesHue ────────────────────────────────────────────────────

describe('resolveHueOverridesHue — hue mode', () => {
  it('returns rowHue for every level when no overrides', () => {
    const result = resolveHueOverridesHue(1, 3, 250, null);
    expect(result).toEqual([250, 250, 250]);
  });

  it('returns 0 for every level when rowHue is null and no overrides', () => {
    const result = resolveHueOverridesHue(1, 3, null, null);
    expect(result).toEqual([0, 0, 0]);
  });

  it('uses override H for a specific level, falls back to rowHue for others', () => {
    const overrides: ColorOverrides = {
      '1,1': { H: 180, C: 0.1 },
    };
    const result = resolveHueOverridesHue(1, 3, 250, overrides);
    expect(result[0]).toBe(250); // no override
    expect(result[1]).toBe(180); // override takes precedence
    expect(result[2]).toBe(250); // no override
  });

  it('override key is scoped to hueIndex — other row overrides are ignored', () => {
    const overrides: ColorOverrides = {
      '2,0': { H: 99, C: 0.05 }, // row 2, level 0 — different row
    };
    const result = resolveHueOverridesHue(1, 3, 250, overrides);
    expect(result).toEqual([250, 250, 250]);
  });

  it('all levels overridden', () => {
    const overrides: ColorOverrides = {
      '0,0': { H: 10, C: 0 },
      '0,1': { H: 20, C: 0 },
      '0,2': { H: 30, C: 0 },
    };
    const result = resolveHueOverridesHue(0, 3, 200, overrides);
    expect(result).toEqual([10, 20, 30]);
  });

  it('returns correct length matching n', () => {
    const result = resolveHueOverridesHue(1, 9, 120, null);
    expect(result).toHaveLength(9);
    expect(result.every((h) => h === 120)).toBe(true);
  });
});

// ── resolveHueOverridesLevel ──────────────────────────────────────────────────

describe('resolveHueOverridesLevel — level mode', () => {
  it('returns row hue for each chromatic row when no overrides', () => {
    // rowIndices [1, 2] correspond to Blue (H=250) and Red (H=25) rows
    const result = resolveHueOverridesLevel(0, [1, 2], [250, 25], null);
    expect(result).toEqual([250, 25]);
  });

  it('uses override H for a row at the given level', () => {
    const overrides: ColorOverrides = {
      '2,1': { H: 45, C: 0.1 }, // row 2 (Red), level 1
    };
    const result = resolveHueOverridesLevel(1, [1, 2], [250, 25], overrides);
    expect(result[0]).toBe(250); // Blue — no override
    expect(result[1]).toBe(45); // Red — overridden
  });

  it('returns 0 when hue is null and no override', () => {
    const result = resolveHueOverridesLevel(0, [1], [null], null);
    expect(result[0]).toBe(0);
  });

  it('override key uses the actual palette row index, not the array index', () => {
    // rowIndices [3, 5] — overrides must use 3 and 5, not 0 and 1
    const overrides: ColorOverrides = {
      '3,2': { H: 99, C: 0.05 },
      '0,2': { H: 77, C: 0.05 }, // wrong row index — should not match
    };
    const result = resolveHueOverridesLevel(2, [3, 5], [120, 200], overrides);
    expect(result[0]).toBe(99); // row 3, level 2 — override matches
    expect(result[1]).toBe(200); // row 5, level 2 — no override
  });

  it('handles empty chromatic rows', () => {
    const result = resolveHueOverridesLevel(0, [], [], null);
    expect(result).toEqual([]);
  });
});

// ── resolveDragIndices ────────────────────────────────────────────────────────

describe('resolveDragIndices', () => {
  it('in hue mode: hueIdx is fixed, lvlIdx follows the dragged point', () => {
    const { hueIdx, lvlIdx } = resolveDragIndices(true, 2, 5, 3);
    expect(hueIdx).toBe(2); // hueIndex fixed
    expect(lvlIdx).toBe(5); // pointIndex = dragged level
  });

  it('in level mode: hueIdx follows the dragged point, lvlIdx is fixed', () => {
    const { hueIdx, lvlIdx } = resolveDragIndices(false, 2, 5, 3);
    expect(hueIdx).toBe(5); // pointIndex = dragged row
    expect(lvlIdx).toBe(3); // levelIndex fixed
  });

  it('edge case: dragging point 0 in hue mode', () => {
    const { hueIdx, lvlIdx } = resolveDragIndices(true, 1, 0, 4);
    expect(hueIdx).toBe(1);
    expect(lvlIdx).toBe(0);
  });

  it('edge case: dragging first row in level mode', () => {
    const { hueIdx, lvlIdx } = resolveDragIndices(false, 1, 0, 4);
    expect(hueIdx).toBe(0);
    expect(lvlIdx).toBe(4);
  });
});

// ── resolveChromaDragH ────────────────────────────────────────────────────────

describe('resolveChromaDragH — H value for a chroma drag commit', () => {
  const rows = makeRows();

  it('returns the row hue when no overrides', () => {
    const H = resolveChromaDragH(1, 0, rows, null);
    expect(H).toBe(250); // Blue row hue
  });

  it('returns override H when override exists', () => {
    const overrides: ColorOverrides = { '1,0': { H: 180, C: 0.1 } };
    const H = resolveChromaDragH(1, 0, rows, overrides);
    expect(H).toBe(180);
  });

  it('returns 0 for gray row (hue is null)', () => {
    const H = resolveChromaDragH(0, 1, rows, null);
    expect(H).toBe(0);
  });

  it('override beats row hue', () => {
    const overrides: ColorOverrides = { '2,2': { H: 99, C: 0.05 } };
    const H = resolveChromaDragH(2, 2, rows, overrides);
    expect(H).toBe(99);
  });

  it('different level of same row does not trigger override', () => {
    const overrides: ColorOverrides = { '1,1': { H: 180, C: 0.1 } }; // row 1, level 1
    const H = resolveChromaDragH(1, 0, rows, overrides); // row 1, level 0 — no match
    expect(H).toBe(250);
  });
});

// ── resolveHueDragC ───────────────────────────────────────────────────────────

describe('resolveHueDragC — C value for a hue drag commit', () => {
  const rows = makeRows();

  it('in hue mode: returns cell C at lvlIdx', () => {
    // Blue row (1), dragging level 1 — C=0.15
    const C = resolveHueDragC(true, 1, 1, 0, rows, null);
    expect(C).toBeCloseTo(0.15);
  });

  it('in level mode: returns cell C at the fixed levelIndex', () => {
    // Red row (2), levelIndex=2 — C=0.09
    const C = resolveHueDragC(false, 2, 1, 2, rows, null);
    expect(C).toBeCloseTo(0.09);
  });

  it('override C beats any cell lookup', () => {
    const overrides: ColorOverrides = { '1,1': { H: 250, C: 0.99 } };
    const C = resolveHueDragC(true, 1, 1, 0, rows, overrides);
    expect(C).toBeCloseTo(0.99);
  });

  it('in level mode: lvlIdx does NOT index the cell — levelIndex does', () => {
    // Even though lvlIdx = 3 (from drag), the C is taken from levelIndex = 1
    const C = resolveHueDragC(false, 1, 3, 1, rows, null);
    // Blue row (1), colors[levelIndex=1].C = 0.15
    expect(C).toBeCloseTo(0.15);
  });

  it('returns 0 when row is missing', () => {
    const C = resolveHueDragC(true, 99, 0, 0, rows, null);
    expect(C).toBe(0);
  });

  it('returns 0 when cell is missing', () => {
    const C = resolveHueDragC(true, 1, 99, 0, rows, null);
    expect(C).toBe(0);
  });
});

// ── Hue mode vs level mode: computed values contract ─────────────────────────

describe('hue mode vs level mode — data selection contract', () => {
  // Chromatic rows live at palette indices 1 and 2
  const chromaRowIndices = [1, 2];
  const chromaHues = [250, 25];

  it('hue mode at index 1 produces 3 hue angles from Blue row', () => {
    // In hue mode for row 1 (Blue, H=250), no overrides → all three levels = 250
    const angles = resolveHueOverridesHue(1, 3, 250, null);
    expect(angles).toHaveLength(3);
    expect(angles.every((h) => h === 250)).toBe(true);
  });

  it('level mode at level 1 produces one hue angle per chromatic row', () => {
    const angles = resolveHueOverridesLevel(1, chromaRowIndices, chromaHues, null);
    expect(angles).toHaveLength(2);
    expect(angles[0]).toBe(250); // Blue
    expect(angles[1]).toBe(25); // Red
  });

  it('hue mode with per-cell override changes only that level', () => {
    const overrides: ColorOverrides = { '1,2': { H: 300, C: 0.1 } };
    const angles = resolveHueOverridesHue(1, 3, 250, overrides);
    expect(angles[0]).toBe(250);
    expect(angles[1]).toBe(250);
    expect(angles[2]).toBe(300); // level 2 overridden
  });

  it('level mode with per-cell override changes only that row', () => {
    const overrides: ColorOverrides = { '1,0': { H: 300, C: 0.1 } }; // Blue row at level 0
    const angles = resolveHueOverridesLevel(0, chromaRowIndices, chromaHues, overrides);
    expect(angles[0]).toBe(300); // Blue overridden
    expect(angles[1]).toBe(25); // Red unchanged
  });

  it('drag index in hue mode: fixed row, varying level', () => {
    for (let lvl = 0; lvl < 3; lvl++) {
      const { hueIdx, lvlIdx } = resolveDragIndices(true, 1, lvl, 0);
      expect(hueIdx).toBe(1);
      expect(lvlIdx).toBe(lvl);
    }
  });

  it('drag index in level mode: varying row, fixed level', () => {
    for (let row = 0; row < 2; row++) {
      const { hueIdx, lvlIdx } = resolveDragIndices(false, 1, row, 2);
      expect(hueIdx).toBe(row);
      expect(lvlIdx).toBe(2);
    }
  });
});
