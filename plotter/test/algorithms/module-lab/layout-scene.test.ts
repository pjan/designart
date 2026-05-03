import { describe, expect, it } from 'vitest';
import {
  createModuleLabParams,
  type ModuleLabLayoutAspect,
  type ModuleLabLayoutMode,
  type ModuleLabLayoutPlacementMode,
} from '../../../src/lib/algorithms/module-lab/params.ts';
import { buildLayoutScene } from '../../../src/lib/algorithms/module-lab/scenes/layout-scene.ts';

describe('module-lab layout scene', () => {
  it.each<ModuleLabLayoutMode>([
    'frame',
    'subdivision',
    'strip',
    'occupancy',
    'frontier',
    'adjacency',
    'placement',
    'outlines',
  ])('builds deterministic layout scene data for %s', (mode) => {
    const params = createModuleLabParams();
    params.scene = 'layout';
    params.seed = 6060;
    params.canvasWidth = 320;
    params.canvasHeight = 240;
    params.layout.mode = mode;
    params.layout.columns = 12;
    params.layout.rows = 8;
    params.layout.placementCount = 12;
    params.layout.maxAttempts = 200;
    params.layout.stripCount = 6;
    params.layout.endcapSize = 1;

    const first = buildLayoutScene(params);
    const second = buildLayoutScene(params);

    expect(first.frame.columns).toBeGreaterThan(0);
    expect(first.rects.length).toBeGreaterThan(0);
    expect(first.canvasRects.length).toBe(first.rects.length);
    expect(first.stats.length).toBeGreaterThan(2);
    expect(signature(first)).toEqual(signature(second));
  });

  it.each<ModuleLabLayoutPlacementMode>(['scan', 'shuffledScan', 'random', 'bestCandidate', 'skyline'])(
    'exposes placement mode %s',
    (placementMode) => {
      const params = createModuleLabParams();
      params.scene = 'layout';
      params.seed = 7070;
      params.layout.mode = 'placement';
      params.layout.columns = 10;
      params.layout.rows = 8;
      params.layout.placementMode = placementMode;
      params.layout.placementCount = 6;
      params.layout.maxAttempts = 160;

      const scene = buildLayoutScene(params);

      expect(scene.placement?.accepted).toBeGreaterThan(0);
      expect(scene.stats.join('\n')).toContain(`placement: ${placementMode}`);
    },
  );

  it.each<ModuleLabLayoutAspect>(['any', 'square', 'double', 'half'])(
    'derives valid placement size choices for aspect %s',
    (aspect) => {
      const params = createModuleLabParams();
      params.scene = 'layout';
      params.seed = 8080;
      params.layout.mode = 'placement';
      params.layout.columns = 10;
      params.layout.rows = 8;
      params.layout.rectMinColumns = 1;
      params.layout.rectMaxColumns = 4;
      params.layout.rectMinRows = 1;
      params.layout.rectMaxRows = 3;
      params.layout.aspect = aspect;
      params.layout.placementMode = 'scan';
      params.layout.placementCount = 4;

      const scene = buildLayoutScene(params);

      expect(scene.placement?.accepted).toBeGreaterThan(0);
      if (aspect === 'double') {
        expect(scene.rects.every((rect) => rect.columns / rect.rows === 2)).toBe(true);
      } else if (aspect === 'half') {
        expect(scene.rects.every((rect) => rect.columns / rect.rows === 0.5)).toBe(true);
      } else if (aspect === 'square') {
        expect(scene.rects.every((rect) => rect.columns === rect.rows)).toBe(true);
      }
    },
  );
});

function signature(scene: ReturnType<typeof buildLayoutScene>) {
  return {
    frame: [scene.frame.columns, scene.frame.rows, scene.frame.originCol, scene.frame.originRow],
    rects: scene.rects.slice(0, 8).map((rect) => [rect.col, rect.row, rect.columns, rect.rows, rect.id]),
    frontier: scene.frontier.slice(0, 8).map((cell) => [cell.coord.col, cell.coord.row, cell.direction]),
    edges: scene.adjacency.edges.slice(0, 8).map((edge) => [edge.a, edge.b, edge.kind, edge.direction]),
    outlines: scene.outlineSegments.slice(0, 8).map((segment) => [
      segment.x1,
      segment.y1,
      segment.x2,
      segment.y2,
      segment.kind,
    ]),
    stats: scene.stats,
  };
}
