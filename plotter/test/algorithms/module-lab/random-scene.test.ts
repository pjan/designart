import { describe, expect, it } from 'vitest';
import {
  createModuleLabParams,
  type ModuleLabRandomDistribution,
} from '../../../src/lib/algorithms/module-lab/params.ts';
import { buildRandomScene } from '../../../src/lib/algorithms/module-lab/scenes/random-scene.ts';

describe('module-lab random scene', () => {
  const distributions: readonly ModuleLabRandomDistribution[] = [
    'uniform',
    'gaussian',
    'triangular',
    'power',
    'exponential',
    'logNormal',
    'weighted',
    'categorical',
    'withoutReplacement',
    'forked',
  ];

  it.each(distributions)('builds deterministic scene data for %s', (distribution) => {
    const params = createModuleLabParams();
    params.scene = 'random';
    params.seed = 4242;
    params.random.distribution = distribution;
    params.random.streamCount = 4;
    params.random.sampleCount = 40;

    const first = buildRandomScene(params);
    const second = buildRandomScene(params);

    expect(first.masterSeed).toBe(4242);
    expect(first.streams).toHaveLength(4);
    expect(first.streams[0]?.points).toHaveLength(40);
    expect(first).toEqual(second);
  });

  it('derives independent seeds per named stream', () => {
    const params = createModuleLabParams();
    params.scene = 'random';
    params.random.streamCount = 5;
    params.random.sampleCount = 8;

    const scene = buildRandomScene(params);
    const seeds = scene.streams.map((stream) => stream.seed);

    expect(new Set(seeds).size).toBe(seeds.length);
  });

  it('clamps stream and sample counts for preview safety', () => {
    const params = createModuleLabParams();
    params.scene = 'random';
    params.random.streamCount = 99;
    params.random.sampleCount = 99999;

    const scene = buildRandomScene(params);

    expect(scene.streams).toHaveLength(8);
    expect(scene.streams[0]?.points).toHaveLength(5000);
  });

  it('uses every bucket before repeating in without-replacement mode', () => {
    const params = createModuleLabParams();
    params.scene = 'random';
    params.random.distribution = 'withoutReplacement';
    params.random.streamCount = 1;
    params.random.sampleCount = 12;

    const scene = buildRandomScene(params);
    const categories = scene.streams[0]?.points.map((point) => point.category) ?? [];

    expect(new Set(categories).size).toBe(12);
  });

  it('uses distribution parameters when building samples', () => {
    const low = createModuleLabParams();
    low.scene = 'random';
    low.random.distribution = 'power';
    low.random.streamCount = 1;
    low.random.sampleCount = 24;
    low.random.powerExponent = 0.4;

    const high = createModuleLabParams();
    high.scene = 'random';
    high.random.distribution = 'power';
    high.random.streamCount = 1;
    high.random.sampleCount = 24;
    high.random.powerExponent = 4;

    expect(buildRandomScene(low).streams[0]?.points.map((point) => point.y)).not.toEqual(
      buildRandomScene(high).streams[0]?.points.map((point) => point.y),
    );
  });
});
