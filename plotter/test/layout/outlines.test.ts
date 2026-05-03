import { describe, expect, it } from 'vitest';
import {
  createGridFrame,
  mergeAxisAlignedSegments,
  rectsToOutlineSegments,
  segmentToCanvasSegment,
} from '../../src/lib/layout/index.ts';

describe('layout outlines', () => {
  it('emits four segments for one rect', () => {
    expect(rectsToOutlineSegments([{ col: 0, row: 0, columns: 2, rows: 1 }])).toHaveLength(4);
  });

  it('removes shared interior edges by default', () => {
    const segments = rectsToOutlineSegments([
      { col: 0, row: 0, columns: 1, rows: 1 },
      { col: 1, row: 0, columns: 1, rows: 1 },
    ]);
    expect(segments).toHaveLength(4);
    expect(segments.some((segment) => segment.axis === 'vertical' && segment.x1 === 1)).toBe(false);
  });

  it('can include interior edges', () => {
    const segments = rectsToOutlineSegments([
      { col: 0, row: 0, columns: 1, rows: 1 },
      { col: 1, row: 0, columns: 1, rows: 1 },
    ], { includeInteriorEdges: true, mergeCollinear: false });
    expect(segments.filter((segment) => segment.kind === 'interior')).toHaveLength(1);
  });

  it('merges collinear segments and extends full spans', () => {
    expect(mergeAxisAlignedSegments([
      { x1: 0, y1: 0, x2: 1, y2: 0, axis: 'horizontal', kind: 'boundary' },
      { x1: 1, y1: 0, x2: 3, y2: 0, axis: 'horizontal', kind: 'boundary' },
    ])).toEqual([{ x1: 0, y1: 0, x2: 3, y2: 0, axis: 'horizontal', kind: 'boundary' }]);

    const extended = rectsToOutlineSegments([{ col: 0, row: 0, columns: 2, rows: 1 }], { extendFullSpanBy: 1 });
    expect(extended.some((segment) => segment.kind === 'extended' && segment.x1 === -1 && segment.x2 === 3)).toBe(true);
  });

  it('converts segments to canvas units', () => {
    const frame = createGridFrame({ bounds: { x: 0, y: 0, width: 20, height: 10 }, columns: 2, rows: 1 });
    expect(segmentToCanvasSegment(frame, {
      x1: 0,
      y1: 0,
      x2: 2,
      y2: 0,
      axis: 'horizontal',
      kind: 'boundary',
    })).toEqual({
      x1: 0,
      y1: 0,
      x2: 20,
      y2: 0,
      axis: 'horizontal',
      kind: 'boundary',
    });
  });
});
