import { describe, expect, it } from 'vitest';
import {
  collectAdjacentRuns,
  mergeRectRun,
  processEndcaps,
  skipRectIndices,
  stripRects,
  subdivideStripRect,
} from '../../src/lib/layout/index.ts';

describe('layout strips', () => {
  it('creates horizontal strips and merges runs', () => {
    const rects = stripRects({ base: { col: 0, row: 0, columns: 12, rows: 2, id: 's' }, orientation: 'horizontal', count: 3 });
    expect(rects.map((rect) => rect.columns)).toEqual([4, 4, 4]);
    expect(mergeRectRun(rects, 1, 2)).toEqual([
      { col: 0, row: 0, columns: 4, rows: 2, id: 's-0' },
      { col: 4, row: 0, columns: 8, rows: 2, id: 's-1', role: undefined },
    ]);
  });

  it('skips and subdivides strip rects', () => {
    const rects = stripRects({ base: { col: 0, row: 0, columns: 8, rows: 2 }, orientation: 'horizontal', count: 2 });
    expect(skipRectIndices(rects, [0])).toHaveLength(1);
    expect(subdivideStripRect(rects, 0, 2).map((rect) => rect.columns)).toEqual([2, 2, 4]);
  });

  it('collects adjacent runs and processes endcaps', () => {
    const rects = [
      { col: 0, row: 0, columns: 4, rows: 2 },
      { col: 4, row: 0, columns: 4, rows: 2 },
      { col: 10, row: 0, columns: 2, rows: 2 },
    ];
    expect(collectAdjacentRuns(rects, 'horizontal').map((run) => run.indices)).toEqual([[0, 1], [2]]);
    const result = processEndcaps({ rects: rects.slice(0, 2), orientation: 'horizontal', size: 1, doubleCap: true });
    expect(result.endcapIndices).toEqual([0, 1]);
    expect(result.rects.map((rect) => rect.columns)).toEqual([1, 1, 6]);
  });
});
