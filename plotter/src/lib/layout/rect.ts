import type { AABB } from '$lib/geometry';
import type { GridRect } from './types.ts';

export function assertGridRect(rect: GridRect): void {
  if (!Number.isInteger(rect.col) || !Number.isInteger(rect.row)) {
    throw new Error('GridRect col and row must be integers');
  }
  if (!Number.isInteger(rect.columns) || !Number.isInteger(rect.rows) || rect.columns <= 0 || rect.rows <= 0) {
    throw new Error('GridRect columns and rows must be positive integers');
  }
}

export function normalizeGridRect(rect: GridRect): GridRect {
  const col = rect.columns < 0 ? rect.col + rect.columns : rect.col;
  const row = rect.rows < 0 ? rect.row + rect.rows : rect.row;
  const out = {
    ...rect,
    col,
    row,
    columns: Math.abs(rect.columns),
    rows: Math.abs(rect.rows),
  };
  assertGridRect(out);
  return out;
}

export function gridRectArea(rect: GridRect): number {
  assertGridRect(rect);
  return rect.columns * rect.rows;
}

export function gridRectAspect(rect: GridRect): number {
  assertGridRect(rect);
  return rect.columns / rect.rows;
}

export function gridRectToAABB(rect: GridRect): AABB {
  assertGridRect(rect);
  return {
    minX: rect.col,
    minY: rect.row,
    maxX: rect.col + rect.columns,
    maxY: rect.row + rect.rows,
  };
}

export function gridRectContainsCoord(rect: GridRect, coord: { readonly col: number; readonly row: number }): boolean {
  assertGridRect(rect);
  return (
    coord.col >= rect.col &&
    coord.col < rect.col + rect.columns &&
    coord.row >= rect.row &&
    coord.row < rect.row + rect.rows
  );
}

export function gridRectsOverlap(a: GridRect, b: GridRect): boolean {
  assertGridRect(a);
  assertGridRect(b);
  return (
    a.col < b.col + b.columns &&
    a.col + a.columns > b.col &&
    a.row < b.row + b.rows &&
    a.row + a.rows > b.row
  );
}

export function gridRectBounds(rects: readonly GridRect[]): GridRect {
  if (rects.length === 0) throw new Error('gridRectBounds requires at least one rect');
  let minCol = Infinity;
  let minRow = Infinity;
  let maxCol = -Infinity;
  let maxRow = -Infinity;
  for (const rect of rects) {
    assertGridRect(rect);
    minCol = Math.min(minCol, rect.col);
    minRow = Math.min(minRow, rect.row);
    maxCol = Math.max(maxCol, rect.col + rect.columns);
    maxRow = Math.max(maxRow, rect.row + rect.rows);
  }
  return {
    col: minCol,
    row: minRow,
    columns: maxCol - minCol,
    rows: maxRow - minRow,
  };
}
