import { describe, expect, it } from 'vitest';
import {
  createGridFrame,
  gridBounds,
  gridCellCenter,
  gridRectToRect,
  gridToCanvasPoint,
  rectToGridRect,
  segmentToCanvasSegment,
} from '../../src/lib/layout/index.ts';

describe('layout frame', () => {
  it('creates fit-by-cell-size frames with aligned margins', () => {
    const frame = createGridFrame({
      bounds: { x: 0, y: 0, width: 105, height: 80 },
      cellSize: 20,
      mode: 'fitByCellSize',
      alignX: 'center',
      alignY: 'end',
    });
    expect(frame.columns).toBe(5);
    expect(frame.rows).toBe(4);
    expect(frame.marginX).toBe(2.5);
    expect(frame.marginY).toBe(0);
  });

  it('creates stretch frames and maps origin offsets', () => {
    const frame = createGridFrame({
      bounds: { x: 10, y: 20, width: 100, height: 50 },
      columns: 10,
      rows: 5,
      originCol: -2,
      originRow: -1,
      mode: 'stretchToCellCount',
    });
    expect(gridToCanvasPoint(frame, { col: -2, row: -1 })).toEqual({ x: 10, y: 20 });
    expect(gridCellCenter(frame, { col: -2, row: -1 })).toEqual({ x: 15, y: 25 });
    expect(gridBounds(frame)).toEqual({ minX: 10, minY: 20, maxX: 110, maxY: 70 });
  });

  it('converts grid rects and canvas rects', () => {
    const frame = createGridFrame({ bounds: { x: 0, y: 0, width: 100, height: 100 }, columns: 10, rows: 10 });
    const rect = gridRectToRect(frame, { col: 2, row: 3, columns: 4, rows: 2, id: 'a' });
    expect(rect).toMatchObject({ x: 20, y: 30, width: 40, height: 20, id: 'a' });
    expect(rectToGridRect(frame, rect)).toEqual({ col: 2, row: 3, columns: 4, rows: 2 });
  });

  it('converts segments to canvas units preserving metadata', () => {
    const frame = createGridFrame({ bounds: { x: 0, y: 0, width: 100, height: 50 }, columns: 10, rows: 5 });
    expect(segmentToCanvasSegment(frame, {
      x1: 0,
      y1: 1,
      x2: 10,
      y2: 1,
      axis: 'horizontal',
      kind: 'extended',
    })).toEqual({
      x1: 0,
      y1: 10,
      x2: 100,
      y2: 10,
      axis: 'horizontal',
      kind: 'extended',
    });
  });

  it('throws on conflicting cell size and cell count', () => {
    expect(() => createGridFrame({
      bounds: { x: 0, y: 0, width: 100, height: 100 },
      columns: 4,
      rows: 4,
      cellSize: 10,
      mode: 'stretchToCellCount',
    })).toThrow(/conflicts/);
  });
});
