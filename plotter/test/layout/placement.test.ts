import { describe, expect, it } from 'vitest';
import { createRandomStream } from '../../src/lib/random/index.ts';
import {
  createGridOccupancy,
  occupancyStats,
  placeGridRects,
} from '../../src/lib/layout/index.ts';

describe('layout placement', () => {
  it('places scan rects without runtime', () => {
    const result = placeGridRects({
      occupancy: createGridOccupancy({ columns: 4, rows: 4 }),
      sizes: [{ columns: 2, rows: 2 }],
      count: 2,
      mode: 'scan',
    });
    expect(result.rects).toEqual([
      { col: 0, row: 0, columns: 2, rows: 2, id: '0' },
      { col: 2, row: 0, columns: 2, rows: 2, id: '1' },
    ]);
    expect(occupancyStats(result.occupancy).occupied).toBe(8);
  });

  it.each(['shuffledScan', 'random', 'bestCandidate'] as const)('is deterministic for %s', (mode) => {
    const options = {
      occupancy: createGridOccupancy({ columns: 8, rows: 8 }),
      sizes: [{ columns: 2, rows: 2, weight: 3 }, { columns: 1, rows: 3 }],
      count: 6,
      maxAttempts: 120,
      mode,
    };
    const a = placeGridRects(options, { rng: createRandomStream(99, 'layout') });
    const b = placeGridRects(options, { rng: createRandomStream(99, 'layout') });
    expect(a.rects).toEqual(b.rects);
  });

  it('supports skyline placement as a required mode', () => {
    const result = placeGridRects({
      occupancy: createGridOccupancy({ columns: 8, rows: 4 }),
      sizes: [{ columns: 3, rows: 2 }, { columns: 2, rows: 1 }],
      count: 3,
      mode: 'skyline',
    });
    expect(result.rects).toHaveLength(3);
    expect(result.terminatedBy).toBe('count');
  });

  it('filters aspect constraints', () => {
    const result = placeGridRects({
      occupancy: createGridOccupancy({ columns: 4, rows: 4 }),
      sizes: [{ columns: 2, rows: 1 }, { columns: 1, rows: 1 }],
      count: 1,
      mode: 'scan',
      requireAspect: 'square',
    });
    expect(result.rects[0]).toMatchObject({ columns: 1, rows: 1 });
  });
});
