import { describe, expect, it } from 'vitest';
import {
  buildBoxFrontFace,
  buildSteppedFrontFace,
  buildCutCornerFrontFace,
  extrudePolygonFaces,
  polygonCentroid,
} from '../../../src/lib/algorithms/trichro/geometry.ts';
import { createGridMetrics } from '../../../src/lib/algorithms/trichro/grid-math.ts';

describe('trichro geometry', () => {
  const grid = createGridMetrics(200, 300, 20);

  it('builds a rectangular box front face', () => {
    const polygon = buildBoxFrontFace(grid, 1, 2, 2, 3);
    expect(polygon.label).toBe('front');
    expect(polygon.points).toHaveLength(4);
    expect(polygonCentroid(polygon.points)).toEqual([40, 70]);
  });

  it('builds a stepped front face with multiple points', () => {
    const polygon = buildSteppedFrontFace(grid, [1, 1], 2, 1, 3, 'downRight');
    expect(polygon.label).toBe('front');
    expect(polygon.points.length).toBeGreaterThan(4);
  });

  it('builds a cut-corner polygon with one removed corner', () => {
    const polygon = buildCutCornerFrontFace(grid, 1, 1, 1, 1, 'upLeft');
    expect(polygon.points).toHaveLength(3);
  });

  it('extrudes visible faces for a front polygon', () => {
    const front = buildBoxFrontFace(grid, 1, 1, 2, 2);
    const faces = extrudePolygonFaces(front.points, 'downRight', 1, grid);
    expect(faces.length).toBeGreaterThan(0);
    expect(faces.every((face) => face.label !== 'front')).toBe(true);
  });
});
