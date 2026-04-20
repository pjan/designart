import { describe, expect, it } from 'vitest';
import { getNoiseStats, ValueNoise3D } from '../../../src/lib/algorithms/trichro/noise.ts';
import { createGridMetrics } from '../../../src/lib/algorithms/trichro/grid-math.ts';
import { DualHashRandom, createHashFromSeed } from '../../../src/lib/algorithms/trichro/prng.ts';

describe('ValueNoise3D', () => {
  it('is deterministic for the same seeded random source', () => {
    const randomA = new DualHashRandom(createHashFromSeed(42));
    const randomB = new DualHashRandom(createHashFromSeed(42));
    const noiseA = new ValueNoise3D(randomA);
    const noiseB = new ValueNoise3D(randomB);

    expect(noiseA.sample(1.2, 3.4, 5.6)).toBeCloseTo(noiseB.sample(1.2, 3.4, 5.6), 12);
    expect(noiseA.sample(9.8, 7.6, 5.4)).toBeCloseTo(noiseB.sample(9.8, 7.6, 5.4), 12);
  });

  it('collects stable noise stats over a grid', () => {
    const noise = new ValueNoise3D(new DualHashRandom(createHashFromSeed(99)));
    const grid = createGridMetrics(100, 200, 20);
    const stats = getNoiseStats(noise, grid, 10, 0);
    expect(stats.min).toBeLessThan(stats.max);
    expect(stats.mean).toBeGreaterThan(stats.min);
    expect(stats.mean).toBeLessThan(stats.max);
  });
});
