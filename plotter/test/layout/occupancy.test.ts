import { describe, expect, it } from 'vitest';
import {
  createGridOccupancy,
  getCell,
  gridRectAvailable,
  markGridRect,
  occupancyIndex,
  occupancySnapshot,
  occupancyStats,
  setCell,
} from '../../src/lib/layout/index.ts';

describe('layout occupancy', () => {
  it('indexes with origin offsets', () => {
    const grid = createGridOccupancy({ columns: 4, rows: 3, originCol: -1, originRow: -2 });
    expect(occupancyIndex(grid, { col: -1, row: -2 })).toBe(0);
    expect(occupancyIndex(grid, { col: 3, row: -2 })).toBeNull();
  });

  it('sets cells immutably', () => {
    const grid = createGridOccupancy({ columns: 2, rows: 2 });
    const next = setCell(grid, { col: 1, row: 1 }, 1);
    expect(getCell(grid, { col: 1, row: 1 })).toBe(0);
    expect(getCell(next, { col: 1, row: 1 })).toBe(1);
    expect(next.values).not.toBe(grid.values);
  });

  it('marks rects and reports stats', () => {
    const grid = createGridOccupancy({ columns: 4, rows: 4 });
    const next = markGridRect(grid, { col: 1, row: 1, columns: 2, rows: 2 });
    expect(gridRectAvailable(next, { col: 0, row: 0, columns: 1, rows: 1 })).toBe(true);
    expect(gridRectAvailable(next, { col: 2, row: 2, columns: 1, rows: 1 })).toBe(false);
    expect(occupancyStats(next)).toMatchObject({ occupied: 4, empty: 12, total: 16, coverage: 0.25 });
    expect(occupancySnapshot(next).occupiedCells).toHaveLength(4);
  });
});
