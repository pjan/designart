import { describe, expect, it } from 'vitest';
import {
  componentToGridRects,
  createGridFrame,
  gridRegionToAABB,
  gridRegionToCanvasPolygons,
  gridRegionToOutlineSegments,
  gridRegionToPolygons,
} from '../../src/lib/layout/index.ts';

describe('layout regions', () => {
  const donut = [
    { col: 0, row: 0 },
    { col: 1, row: 0 },
    { col: 2, row: 0 },
    { col: 0, row: 1 },
    { col: 2, row: 1 },
    { col: 0, row: 2 },
    { col: 1, row: 2 },
    { col: 2, row: 2 },
  ];

  it('converts component cells to merged grid rects', () => {
    expect(componentToGridRects([
      { col: 0, row: 0 },
      { col: 1, row: 0 },
      { col: 0, row: 1 },
      { col: 1, row: 1 },
      { col: 3, row: 1 },
    ])).toEqual([
      { col: 0, row: 0, columns: 2, rows: 2 },
      { col: 3, row: 1, columns: 1, rows: 1 },
    ]);
  });

  it('computes aabb and outline segments for occupied cells', () => {
    expect(gridRegionToAABB(donut)).toEqual({ col: 0, row: 0, columns: 3, rows: 3 });
    expect(gridRegionToOutlineSegments(donut)).toHaveLength(8);
  });

  it('classifies holes by containment depth', () => {
    const polygons = gridRegionToPolygons(donut);

    expect(polygons).toHaveLength(1);
    expect(polygons[0]?.outer.depth).toBe(0);
    expect(polygons[0]?.holes).toHaveLength(1);
    expect(polygons[0]?.holes[0]?.depth).toBe(1);
  });

  it('converts region polygons to canvas coordinates', () => {
    const frame = createGridFrame({ bounds: { x: 10, y: 20, width: 30, height: 30 }, columns: 3, rows: 3 });
    const polygons = gridRegionToCanvasPolygons(frame, [{ col: 0, row: 0 }]);

    expect(polygons[0]?.bounds).toEqual({ x: 10, y: 20, width: 10, height: 10 });
    expect(polygons[0]?.outer.points[0]).toEqual({ x: 10, y: 20 });
  });
});
