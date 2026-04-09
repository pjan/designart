/**
 * Pure logic for ChartColumn.
 * Extracted for unit testing; imported by ChartColumn.svelte.
 */

import type { GeneratedRow, GeneratedCell, ColorOverrides, OverrideKey } from './types.js';

// ── Tagged union for chart data source ────────────────────────────────────────

/**
 * Discriminated union describing the two display modes of ChartColumn.
 *
 * - `hue`: shows all 9 levels of a single palette row. `row` is the row being
 *   inspected; `colors` are `row.colors`; `n` is 9.
 * - `level`: shows one level across all chromatic rows. `rowIndices` are the
 *   palette-level indices of those rows; `hues` are their base hue angles
 *   (guaranteed non-null because gray rows are excluded); `n` is the number
 *   of chromatic rows.
 *
 * Using a tagged union eliminates the 5 nullable variables (`row`, `colors`,
 * `n`, `rowIndices`, `hues`) and the `!` assertions that guarded them.
 */
export type ChartSource =
  | { kind: 'hue'; row: GeneratedRow; colors: GeneratedCell[]; n: number }
  | { kind: 'level'; rowIndices: number[]; hues: number[]; colors: GeneratedCell[]; n: number };

/**
 * Build a ChartSource from palette rows and the current selection mode.
 * This is the single place where null-checks on `hue` rows are performed.
 */
export function buildChartSource(
  rows: GeneratedRow[],
  hueIndex: number,
  levelIndex: number,
  mode: 'hue' | 'level',
): ChartSource {
  if (mode === 'hue') {
    const row = rows[hueIndex]!;
    return { kind: 'hue', row, colors: row.colors, n: row.colors.length };
  }
  const chromaRows = rows.filter((r): r is GeneratedRow & { hue: number } => r.hue !== null);
  const rowIndices = chromaRows.map((r) => rows.indexOf(r));
  const colors = chromaRows.map((r) => r.colors[levelIndex]!);
  const hues = chromaRows.map((r) => r.hue); // number[] — filter guarantees non-null
  return { kind: 'level', rowIndices, hues, colors, n: colors.length };
}

// ── Hue-override resolution ───────────────────────────────────────────────────

/**
 * In hue mode: return the effective hue angle for each level.
 * Priority: colorOverrides[hueIndex, i].H → rowHue → 0
 */
export function resolveHueOverridesHue(
  hueIndex: number,
  n: number,
  rowHue: number | null,
  colorOverrides: ColorOverrides | null | undefined,
): number[] {
  return Array.from({ length: n }, (_, i) => {
    const key = `${hueIndex},${i}` as OverrideKey;
    return colorOverrides?.[key]?.H ?? rowHue ?? 0;
  });
}

/**
 * In level mode: return the effective hue angle for each chromatic row.
 * Priority: colorOverrides[rowIndices[i], levelIndex].H → hues[i] → 0
 */
export function resolveHueOverridesLevel(
  levelIndex: number,
  rowIndices: number[],
  hues: (number | null)[],
  colorOverrides: ColorOverrides | null | undefined,
): number[] {
  return rowIndices.map((hIdx, i) => {
    const key = `${hIdx},${levelIndex}` as OverrideKey;
    return colorOverrides?.[key]?.H ?? hues[i] ?? 0;
  });
}

// ── Drag index resolution ─────────────────────────────────────────────────────

/**
 * Compute palette indices (hueIdx, lvlIdx) from a drag commit.
 * In hue mode: hueIdx is fixed, lvlIdx is the dragged point.
 * In level mode: hueIdx is the dragged point (row), lvlIdx is fixed.
 */
export function resolveDragIndices(
  isHue: boolean,
  hueIndex: number,
  pointIndex: number,
  levelIndex: number,
): { hueIdx: number; lvlIdx: number } {
  return {
    hueIdx: isHue ? hueIndex : pointIndex,
    lvlIdx: isHue ? pointIndex : levelIndex,
  };
}

// ── Drag state lookups ────────────────────────────────────────────────────────

/**
 * For a chroma drag commit: return the H to pair with the new C.
 * Priority: colorOverrides[hueIdx, lvlIdx].H → rows[hueIdx].hue → 0
 */
export function resolveChromaDragH(
  hueIdx: number,
  lvlIdx: number,
  rows: GeneratedRow[],
  colorOverrides: ColorOverrides | null | undefined,
): number {
  const overrideKey = `${hueIdx},${lvlIdx}` as OverrideKey;
  return colorOverrides?.[overrideKey]?.H ?? rows[hueIdx]?.hue ?? 0;
}

/**
 * For a hue drag commit: return the C to pair with the new H.
 * Priority: colorOverrides[hueIdx, lvlIdx].C → cell C at the appropriate index → 0
 *
 * In hue mode the relevant cell is at lvlIdx; in level mode it stays at levelIndex
 * (the fixed level), regardless of which row is being dragged.
 */
export function resolveHueDragC(
  isHue: boolean,
  hueIdx: number,
  lvlIdx: number,
  levelIndex: number,
  rows: GeneratedRow[],
  colorOverrides: ColorOverrides | null | undefined,
): number {
  const overrideKey = `${hueIdx},${lvlIdx}` as OverrideKey;
  return (
    colorOverrides?.[overrideKey]?.C ??
    (isHue ? rows[hueIdx]?.colors[lvlIdx]?.C : rows[hueIdx]?.colors[levelIndex]?.C) ??
    0
  );
}
