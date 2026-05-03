import { describe, expect, it } from 'vitest';
import {
  cellsTouchedBySegment,
  createGridOccupancy,
  getCell,
  gridWalkSegmentToLayoutSegment,
  markSegmentsOccupied,
} from '../../src/lib/layout/index.ts';

describe('layout rasterize', () => {
  it('enumerates axis-aligned segment cells with optional endpoint exclusion', () => {
    const segment = { from: { col: 0, row: 1 }, to: { col: 3, row: 1 }, direction: 'right' as const };

    expect(cellsTouchedBySegment(segment)).toEqual([
      { col: 0, row: 1 },
      { col: 1, row: 1 },
      { col: 2, row: 1 },
      { col: 3, row: 1 },
    ]);
    expect(cellsTouchedBySegment(segment, { includeEndpoints: false })).toEqual([
      { col: 1, row: 1 },
      { col: 2, row: 1 },
    ]);
  });

  it('marks all segments into one immutable occupancy clone', () => {
    const grid = createGridOccupancy({ columns: 4, rows: 3 });
    const next = markSegmentsOccupied(grid, [
      { from: { col: 0, row: 1 }, to: { col: 2, row: 1 }, direction: 'right' },
    ]);

    expect(next).not.toBe(grid);
    expect(getCell(grid, { col: 1, row: 1 })).toBe(0);
    expect(getCell(next, { col: 0, row: 1 })).toBe(1);
    expect(getCell(next, { col: 1, row: 1 })).toBe(1);
    expect(getCell(next, { col: 2, row: 1 })).toBe(1);
  });

  it('converts walk segments to centerline layout segments', () => {
    expect(gridWalkSegmentToLayoutSegment({
      from: { col: 0, row: 2 },
      to: { col: 3, row: 2 },
      direction: 'right',
    })).toEqual({
      x1: 0.5,
      y1: 2.5,
      x2: 3.5,
      y2: 2.5,
      axis: 'horizontal',
      kind: 'interior',
    });
  });
});
