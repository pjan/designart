import { describe, expect, it } from 'vitest';
import {
  collectBoundaryCells,
  collectFrontierCells,
  createGridOccupancy,
  markGridRect,
} from '../../src/lib/layout/index.ts';

describe('layout frontier', () => {
  it('collects 4-way frontier cells around a single occupied cell', () => {
    const grid = markGridRect(createGridOccupancy({ columns: 3, rows: 3 }), { col: 1, row: 1, columns: 1, rows: 1 });
    expect(collectFrontierCells(grid).map((cell) => cell.coord)).toEqual([
      { col: 1, row: 0 },
      { col: 2, row: 1 },
      { col: 1, row: 2 },
      { col: 0, row: 1 },
    ]);
    expect(collectBoundaryCells(grid)).toEqual([{ col: 1, row: 1 }]);
  });

  it('can include outside frontier coordinates', () => {
    const grid = markGridRect(createGridOccupancy({ columns: 1, rows: 1 }), { col: 0, row: 0, columns: 1, rows: 1 });
    expect(collectFrontierCells(grid, { includeOutside: true, boundsPadding: 1 })).toHaveLength(4);
  });
});
