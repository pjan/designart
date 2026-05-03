import { describe, expect, it } from 'vitest';
import {
  createModuleLabParams,
  type ModuleLabSamplingType,
} from '../../../src/lib/algorithms/module-lab/params.ts';
import { buildSamplingScene } from '../../../src/lib/algorithms/module-lab/scenes/sampling-scene.ts';

describe('module-lab sampling scene', () => {
  const types: readonly ModuleLabSamplingType[] = [
    'rect',
    'circle',
    'polygon',
    'halton',
    'r2',
    'jitteredR2',
    'grid',
    'hexGrid',
    'phyllotaxis',
    'weighted',
    'poisson',
    'variablePoisson',
    'bestCandidate',
    'rectEdge',
    'polyline',
    'contour',
    'voronoi',
    'lloyd',
    'clustered',
  ];

  it.each(types)('builds deterministic sampling data for %s', (type) => {
    const params = createModuleLabParams();
    params.scene = 'sampling';
    params.seed = 8181;
    params.canvasWidth = 256;
    params.canvasHeight = 256;
    params.sampling.type = type;
    params.sampling.count = 60;
    params.sampling.spacing = 28;
    params.sampling.radius = 96;
    params.sampling.minSpacing = 14;
    params.sampling.maxSpacing = 34;
    params.sampling.maxAttempts = 2500;
    params.sampling.contourCellSize = 24;
    params.sampling.lloydIterations = 2;
    if (type === 'contour') params.sampling.contourValue = 0.25;

    const first = buildSamplingScene(params);
    const second = buildSamplingScene(params);

    expect(first.type).toBe(type);
    expect(first.points.length).toBeGreaterThan(0);
    expect(first.bounds).toEqual(second.bounds);
    expect(first.circle).toEqual(second.circle);
    expect(first.polygon).toEqual(second.polygon);
    expect(first.path).toEqual(second.path);
    expect(first.points).toEqual(second.points);
    expect(first.result).toEqual(second.result);
    expect(first.voronoi).toEqual(second.voronoi);
  });

  it('builds Voronoi diagram data for Voronoi and Lloyd views', () => {
    const params = createModuleLabParams();
    params.scene = 'sampling';
    params.canvasWidth = 256;
    params.canvasHeight = 256;
    params.sampling.type = 'voronoi';
    params.sampling.voronoiFixture = 'r2';
    params.sampling.count = 24;

    const voronoi = buildSamplingScene(params);
    expect(voronoi.voronoi?.cells).toHaveLength(voronoi.points.length);
    expect(voronoi.voronoi?.edges.length).toBeGreaterThan(0);

    params.sampling.type = 'lloyd';
    params.sampling.lloydIterations = 1;
    const lloyd = buildSamplingScene(params);
    expect(lloyd.voronoi?.cells).toHaveLength(lloyd.points.length);
    expect(lloyd.points).not.toEqual(voronoi.points);
  });

  it('reports rejection stats for rejection-based samplers', () => {
    const params = createModuleLabParams();
    params.scene = 'sampling';
    params.sampling.type = 'weighted';
    params.sampling.count = 40;

    const scene = buildSamplingScene(params);

    expect(scene.result?.attempts).toBeGreaterThanOrEqual(scene.points.length);
    expect(scene.result?.terminatedBy).toMatch(/count|maxAttempts/);
  });
});
