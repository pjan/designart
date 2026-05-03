import type { GridCoord, GridOccupancy, GridOccupancyValue, GridRect, OccupancySnapshot, OccupancyStats } from './types.ts';
import { assertGridRect } from './rect.ts';

export function createGridOccupancy(options: {
  readonly columns: number;
  readonly rows: number;
  readonly originCol?: number;
  readonly originRow?: number;
  readonly fill?: GridOccupancyValue;
}): GridOccupancy {
  const { columns, rows } = options;
  if (!Number.isInteger(columns) || columns <= 0 || !Number.isInteger(rows) || rows <= 0) {
    throw new Error('occupancy columns and rows must be positive integers');
  }
  const values = new Uint8Array(columns * rows);
  values.fill(options.fill ?? 0);
  return {
    columns,
    rows,
    originCol: options.originCol ?? 0,
    originRow: options.originRow ?? 0,
    values,
  };
}

export function cloneGridOccupancy(grid: GridOccupancy): GridOccupancy {
  return { ...grid, values: new Uint8Array(grid.values) };
}

export function occupancyIndex(grid: GridOccupancy, coord: GridCoord): number | null {
  const col = coord.col - grid.originCol;
  const row = coord.row - grid.originRow;
  if (col < 0 || row < 0 || col >= grid.columns || row >= grid.rows) return null;
  return row * grid.columns + col;
}

export function isInsideOccupancy(grid: GridOccupancy, coord: GridCoord): boolean {
  return occupancyIndex(grid, coord) !== null;
}

export function getCell(grid: GridOccupancy, coord: GridCoord): GridOccupancyValue | null {
  const index = occupancyIndex(grid, coord);
  if (index === null) return null;
  return grid.values[index] === 1 ? 1 : 0;
}

export function setCell(grid: GridOccupancy, coord: GridCoord, value: GridOccupancyValue): GridOccupancy {
  const index = occupancyIndex(grid, coord);
  if (index === null) return cloneGridOccupancy(grid);
  const next = cloneGridOccupancy(grid);
  next.values[index] = value;
  return next;
}

export function markGridRect(grid: GridOccupancy, rect: GridRect, value: GridOccupancyValue = 1): GridOccupancy {
  assertGridRect(rect);
  const next = cloneGridOccupancy(grid);
  for (let row = rect.row; row < rect.row + rect.rows; row++) {
    for (let col = rect.col; col < rect.col + rect.columns; col++) {
      const index = occupancyIndex(next, { col, row });
      if (index !== null) next.values[index] = value;
    }
  }
  return next;
}

export function gridRectAvailable(grid: GridOccupancy, rect: GridRect): boolean {
  assertGridRect(rect);
  for (let row = rect.row; row < rect.row + rect.rows; row++) {
    for (let col = rect.col; col < rect.col + rect.columns; col++) {
      const value = getCell(grid, { col, row });
      if (value !== 0) return false;
    }
  }
  return true;
}

export function occupancyStats(grid: GridOccupancy): OccupancyStats {
  let occupied = 0;
  for (const value of grid.values) if (value === 1) occupied++;
  const total = grid.columns * grid.rows;
  return {
    occupied,
    empty: total - occupied,
    total,
    coverage: total === 0 ? 0 : occupied / total,
  };
}

export function occupancySnapshot(grid: GridOccupancy): OccupancySnapshot {
  const emptyCells: GridCoord[] = [];
  const occupiedCells: GridCoord[] = [];
  for (let row = 0; row < grid.rows; row++) {
    for (let col = 0; col < grid.columns; col++) {
      const coord = { col: col + grid.originCol, row: row + grid.originRow };
      const value = grid.values[row * grid.columns + col];
      if (value === 1) occupiedCells.push(coord);
      else emptyCells.push(coord);
    }
  }
  return {
    occupancy: grid,
    stats: occupancyStats(grid),
    emptyCells,
    occupiedCells,
  };
}
