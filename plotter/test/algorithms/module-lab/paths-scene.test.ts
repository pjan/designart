import { describe, expect, it } from 'vitest';
import {
  createModuleLabParams,
  type ModuleLabPathSource,
} from '../../../src/lib/algorithms/module-lab/params.ts';
import { buildPathsScene } from '../../../src/lib/algorithms/module-lab/scenes/paths-scene.ts';

describe('module-lab paths scene', () => {
  const sources: readonly ModuleLabPathSource[] = ['wave', 'loop', 'cornered', 'spiral'];

  it.each(sources)('builds deterministic path scene data for %s', (source) => {
    const params = createModuleLabParams();
    params.scene = 'paths';
    params.canvasWidth = 420;
    params.canvasHeight = 360;
    params.paths.source = source;
    params.paths.pointCount = 24;
    params.paths.closed = source === 'loop';

    const first = buildPathsScene(params);
    const second = buildPathsScene(params);

    expect(first.source.length).toBeGreaterThan(3);
    expect(first.metrics.length).toBeGreaterThan(0);
    expect(first.resampledSpacing.length).toBeGreaterThan(1);
    expect(first.resampledCount).toHaveLength(params.paths.resampleCount);
    expect(first.stamps.length).toBeGreaterThan(0);
    expect(sceneSignature(first)).toEqual(sceneSignature(second));
  });

  it('captures unsupported offset join errors without failing scene generation', () => {
    const params = createModuleLabParams();
    params.scene = 'paths';
    params.paths.joinType = 'round';

    const scene = buildPathsScene(params);

    expect(scene.metrics.offsetError).toContain('only supports miter');
    expect(scene.offsetLeft).toEqual([]);
    expect(scene.offsetRight).toEqual([]);
  });

  it('computes morph and similarity metrics from equal-count resampled paths', () => {
    const params = createModuleLabParams();
    params.scene = 'paths';
    params.paths.resampleCount = 32;
    params.paths.similarityResampleCount = 32;
    params.paths.morphT = 0.5;

    const scene = buildPathsScene(params);

    expect(scene.morph).toHaveLength(32);
    expect(scene.metrics.hausdorff).toBeGreaterThan(0);
    expect(scene.metrics.frechet).toBeGreaterThan(0);
  });
});

function sceneSignature(scene: ReturnType<typeof buildPathsScene>) {
  return {
    source: scene.source.map(roundPoint),
    smoothed: scene.smoothed.slice(0, 3).map(roundPoint),
    resampled: scene.resampledSpacing.length,
    simplified: scene.simplified.length,
    dashes: scene.dashes.map((dash) => dash.length),
    metrics: {
      length: Number(scene.metrics.length.toFixed(3)),
      area: Number(scene.metrics.area.toFixed(3)),
      winding: scene.metrics.winding,
      hausdorff: Number(scene.metrics.hausdorff.toFixed(3)),
      frechet: Number(scene.metrics.frechet.toFixed(3)),
    },
  };
}

function roundPoint(point: { x: number; y: number }) {
  return {
    x: Number(point.x.toFixed(3)),
    y: Number(point.y.toFixed(3)),
  };
}
