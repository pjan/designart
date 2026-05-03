import { describe, expect, it } from 'vitest';
import {
  GRID_DIRECTIONS_4,
  GRID_DIRECTIONS_8,
  LAYOUT_SCENE_MODES,
  RECT_PLACEMENT_MODES,
  cellsTouchedBySegment,
  componentAdjacencyGraph,
  connectedComponents,
  floodFillRegion,
  gridDistanceMap,
  gridRegionToPolygons,
  gridWalkSegmentToLayoutSegment,
  markSegmentsOccupied,
  randomOrthogonalWalk,
} from '../../src/lib/layout/index.ts';
import { DEFAULT_LAYOUT_RECIPE } from '../../src/lib/layout/recipes.ts';

describe('layout public api', () => {
  it('exports stable constants', () => {
    expect(GRID_DIRECTIONS_4).toEqual(['up', 'right', 'down', 'left']);
    expect(GRID_DIRECTIONS_8).toContain('upLeft');
    expect(RECT_PLACEMENT_MODES).toEqual(['scan', 'shuffledScan', 'random', 'bestCandidate', 'skyline']);
    expect(LAYOUT_SCENE_MODES).toContain('placement');
    expect(LAYOUT_SCENE_MODES).toEqual(expect.arrayContaining(['walk', 'components', 'distance', 'regions']));
  });

  it('exports phase 2 layout algorithms', () => {
    expect(typeof floodFillRegion).toBe('function');
    expect(typeof connectedComponents).toBe('function');
    expect(typeof componentAdjacencyGraph).toBe('function');
    expect(typeof gridDistanceMap).toBe('function');
    expect(typeof randomOrthogonalWalk).toBe('function');
    expect(typeof markSegmentsOccupied).toBe('function');
    expect(typeof cellsTouchedBySegment).toBe('function');
    expect(typeof gridWalkSegmentToLayoutSegment).toBe('function');
    expect(typeof gridRegionToPolygons).toBe('function');
  });

  it('keeps recipe records serializable', () => {
    const json = JSON.stringify(DEFAULT_LAYOUT_RECIPE);
    expect(json).toContain('"kind":"layout"');
    expect(json).toContain('"mode":"scan"');
  });
});
