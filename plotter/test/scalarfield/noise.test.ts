import { describe, expect, it } from 'vitest';
import { createRandomStream } from '../../src/lib/random';
import {
  PerlinNoise,
  ValueNoise3D,
  createScalarField,
  createValueNoise3D,
} from '../../src/lib/scalarfield';

describe('scalar field value noise', () => {
  it('is deterministic for the same seeded random source', () => {
    const noiseA = new ValueNoise3D(createRandomStream(42, 'noise'));
    const noiseB = new ValueNoise3D(createRandomStream(42, 'noise'));

    expect(noiseA.sample(1.2, 3.4, 5.6)).toBeCloseTo(noiseB.sample(1.2, 3.4, 5.6), 12);
    expect(noiseA.sample(9.8, 7.6, 5.4)).toBeCloseTo(noiseB.sample(9.8, 7.6, 5.4), 12);
  });

  it('can be constructed through the helper', () => {
    const noise = createValueNoise3D(createRandomStream(123, 'noise'));

    expect(noise.sample(0, 0, 0)).toBeGreaterThanOrEqual(0);
    expect(noise.sample(0, 0, 0)).toBeLessThanOrEqual(1);
  });

  it('creates deterministic scalar field noise from config', () => {
    const fieldA = createScalarField({ type: 'noise', noiseType: 'value', seed: 99 });
    const fieldB = createScalarField({ type: 'noise', noiseType: 'value', seed: 99 });

    expect(fieldA.sample(4.2, 7.1, 2)).toBeCloseTo(fieldB.sample(4.2, 7.1, 2), 12);
    expect(fieldA.metadata.rangeKind).toBe('unit');
  });

  it('supports deterministic coordinate-hashed white noise', () => {
    const field = createScalarField({ type: 'noise', noiseType: 'white', seed: 99 });

    expect(field.sample(1.1, 2.2, 3.3)).toBe(field.sample(1.9, 2.8, 3.1));
    expect(field.sample(1.1, 2.2, 3.3)).not.toBe(field.sample(2.1, 2.2, 3.3));
  });

  it('provides deterministic seeded Perlin noise', () => {
    const noiseA = new PerlinNoise(123);
    const noiseB = new PerlinNoise(123);
    const field = createScalarField({ type: 'noise', noiseType: 'perlin', seed: 123 });

    expect(noiseA.noise(0.25, 0.5)).toBeCloseTo(noiseB.noise(0.25, 0.5), 12);
    expect(field.sample(0.25, 0.5)).toBeCloseTo(noiseA.noise(0.25, 0.5), 12);
    expect(field.metadata.rangeKind).toBe('unit');
  });
});
