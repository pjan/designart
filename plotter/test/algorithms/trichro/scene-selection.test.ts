import { describe, expect, it } from 'vitest';
import { buildBoxFrontFace } from '../../../src/lib/algorithms/trichro/geometry.ts';
import { createGridMetrics } from '../../../src/lib/algorithms/trichro/grid-math.ts';
import {
  gridCellHasPolygonSample,
  rectHasPolygonSample,
} from '../../../src/lib/algorithms/trichro/scene-selection.ts';

describe('scene selection helpers', () => {
  it('detects when a polygon covers a sampled grid cell', () => {
    const grid = createGridMetrics(100, 100, 10);
    const polygon = buildBoxFrontFace(grid, 0, 0, 1, 1);

    expect(gridCellHasPolygonSample(polygon, grid, 0, 0)).toBe(true);
    expect(gridCellHasPolygonSample(polygon, grid, 2, 2)).toBe(false);
  });

  it('detects when a polygon intersects a sampled grid rectangle', () => {
    const grid = createGridMetrics(100, 100, 10);
    const polygon = buildBoxFrontFace(grid, 1, 1, 1, 1);

    expect(rectHasPolygonSample(polygon, grid, 0, 0, 2, 2)).toBe(true);
    expect(rectHasPolygonSample(polygon, grid, 3, 3, 2, 2)).toBe(false);
  });
});
