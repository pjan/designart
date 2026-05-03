import { describe, expect, it } from 'vitest';
import { createGridOccupancy, gridDistanceMap } from '../../src/lib/layout/index.ts';

describe('layout distance', () => {
  it('computes multi-source manhattan distances with passability', () => {
    const grid = createGridOccupancy({ columns: 4, rows: 3 });
    grid.values.set([
      1, 0, 0, 0,
      0, 1, 1, 0,
      0, 0, 0, 1,
    ]);

    const distance = gridDistanceMap(grid, {
      sourceValue: (_value, coord) => coord.col === 0 && coord.row === 0,
      passableValue: (_value, coord) => !(coord.col === 1 && coord.row === 1),
    });

    expect([...distance.values]).toEqual([
      0, 1, 2, 3,
      1, -1, 3, 4,
      2, 3, 4, 5,
    ]);
    expect(distance.maxDistance).toBe(5);
  });

  it('returns all unreachable when no accepted source exists', () => {
    const grid = createGridOccupancy({ columns: 2, rows: 1 });

    const distance = gridDistanceMap(grid);

    expect([...distance.values]).toEqual([-1, -1]);
    expect(distance.maxDistance).toBe(-1);
  });
});
