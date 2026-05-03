import { describe, expect, it } from 'vitest';
import {
  createModuleLabParams,
  type ModuleLabFillPattern,
  type ModuleLabFillRegion,
} from '../../../src/lib/algorithms/module-lab/params.ts';
import { buildFillsScene } from '../../../src/lib/algorithms/module-lab/scenes/fills-scene.ts';

describe('module-lab fills scene', () => {
  it.each<ModuleLabFillPattern>([
    'hatch',
    'crossHatch',
    'stipple',
    'stripe',
    'tile',
    'contour',
    'flowHatch',
    'materialMarks',
  ])('builds deterministic fill scene data for %s', (patternKind) => {
    const params = createModuleLabParams();
    params.scene = 'fills';
    params.seed = 4242;
    params.canvasWidth = 280;
    params.canvasHeight = 220;
    params.fills.patternKind = patternKind;
    params.fills.regionKind = 'polygon';
    params.fills.count = 72;
    params.fills.spacing = 24;
    params.fills.maxItems = 260;
    params.fills.minSegmentLength = 8;
    params.fills.densityMode = 'constant';
    params.fills.densityValue = 1;

    const first = buildFillsScene(params);
    const second = buildFillsScene(params);

    expect(first.layers[0]?.pattern.kind).toBe(patternKind);
    expect(totalArtifacts(first)).toBeGreaterThan(0);
    expect(signature(first)).toEqual(signature(second));
  });

  it.each<ModuleLabFillRegion>(['rect', 'aabb', 'circle', 'polygon', 'scalarMask'])(
    'exposes region kind %s',
    (regionKind) => {
      const params = createModuleLabParams();
      params.scene = 'fills';
      params.seed = 5151;
      params.canvasWidth = 240;
      params.canvasHeight = 210;
      params.fills.patternKind = 'stipple';
      params.fills.regionKind = regionKind;
      params.fills.count = 80;
      params.fills.densityValue = 1;
      params.fills.densityMode = 'constant';

      const scene = buildFillsScene(params);

      expect(scene.region.kind).toBe(regionKind);
      expect(scene.regionOutline.length).toBeGreaterThan(2);
      expect(scene.result.points.length).toBeGreaterThan(0);
    },
  );

  it('serializes recipe options as data-bearing layer records', () => {
    const params = createModuleLabParams();
    params.scene = 'fills';
    params.fills.patternKind = 'tile';
    params.fills.orientationMode = 'scalarGradient';
    params.fills.tileLattice = 'r2';

    const scene = buildFillsScene(params);
    const json = JSON.stringify(scene.layers, (_key, value) => {
      if (value && typeof value === 'object' && 'sample' in value) return '[sampler]';
      if (value && typeof value === 'object' && 'field' in value) return { ...value, field: '[field]' };
      return value;
    });

    expect(json).toContain('"kind":"tile"');
    expect(json).toContain('"lattice":"r2"');
    expect(json).toContain('"type":"scalarGradient"');
  });
});

function totalArtifacts(scene: ReturnType<typeof buildFillsScene>): number {
  return scene.result.lines.length + scene.result.points.length + scene.result.tiles.length + scene.result.marks.length;
}

function signature(scene: ReturnType<typeof buildFillsScene>) {
  return {
    region: scene.region.kind,
    outline: scene.regionOutline.slice(0, 3).map((point) => [Number(point.x.toFixed(3)), Number(point.y.toFixed(3))]),
    lines: scene.result.lines.slice(0, 4).map((line) => [
      line.role,
      line.points.length,
      Number((line.points[0]?.x ?? 0).toFixed(3)),
      Number((line.points[0]?.y ?? 0).toFixed(3)),
    ]),
    points: scene.result.points.slice(0, 6).map((point) => [
      Number(point.point.x.toFixed(3)),
      Number(point.point.y.toFixed(3)),
      Number((point.radius ?? 0).toFixed(3)),
    ]),
    tiles: scene.result.tiles.slice(0, 6).map((tile) => [
      Number(tile.point.x.toFixed(3)),
      Number(tile.point.y.toFixed(3)),
      Number(tile.angle.toFixed(3)),
      Number(tile.scale.toFixed(3)),
    ]),
    marks: scene.result.marks.slice(0, 6).map((mark) => mark.kind),
    stats: scene.stats,
  };
}
