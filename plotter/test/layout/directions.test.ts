import { describe, expect, it } from 'vitest';
import {
  directionOffset,
  gridNeighbors,
  neighborCoord,
  oppositeDirection,
} from '../../src/lib/layout/index.ts';

describe('layout directions', () => {
  it('returns direction offsets and scaled neighbors', () => {
    expect(directionOffset('upRight')).toEqual({ col: 1, row: -1 });
    expect(neighborCoord({ col: 3, row: 4 }, 'downLeft', 2)).toEqual({ col: 1, row: 6 });
  });

  it('returns deterministic 4-way and 8-way neighbors', () => {
    expect(gridNeighbors({ col: 0, row: 0 }, '4')).toEqual([
      { col: 0, row: -1 },
      { col: 1, row: 0 },
      { col: 0, row: 1 },
      { col: -1, row: 0 },
    ]);
    expect(gridNeighbors({ col: 0, row: 0 }, '8')).toHaveLength(8);
  });

  it('returns opposite directions', () => {
    expect(oppositeDirection('upLeft')).toBe('downRight');
  });
});
