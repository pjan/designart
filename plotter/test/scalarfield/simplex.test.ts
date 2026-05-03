import { describe, expect, it } from 'vitest';
import { createSimplexNoise2D, createSimplexNoise3D } from '../../src/lib/scalarfield/simplex.ts';
import { PerlinNoise } from '../../src/lib/scalarfield/noise.ts';

describe('createSimplexNoise2D', () => {
  it('is deterministic for the same seed', () => {
    const noiseA = createSimplexNoise2D(42);
    const noiseB = createSimplexNoise2D(42);

    expect(noiseA(1.5, 2.3)).toBe(noiseB(1.5, 2.3));
    expect(noiseA(0.1, 0.7)).toBe(noiseB(0.1, 0.7));
    expect(noiseA(-3.2, 4.1)).toBe(noiseB(-3.2, 4.1));
  });

  it('produces different values for different seeds', () => {
    const noiseA = createSimplexNoise2D(42);
    const noiseB = createSimplexNoise2D(99);

    // At most positions, different seeds should produce different values
    const valA = noiseA(1.5, 2.3);
    const valB = noiseB(1.5, 2.3);
    expect(valA).not.toBe(valB);
  });

  it('returns bounded output', () => {
    const noise = createSimplexNoise2D(123);
    let min = Infinity;
    let max = -Infinity;

    for (let x = -10; x <= 10; x += 0.37) {
      for (let y = -10; y <= 10; y += 0.37) {
        const v = noise(x, y);
        if (v < min) min = v;
        if (v > max) max = v;
        expect(Number.isFinite(v)).toBe(true);
      }
    }

    // Should be bounded in approximately [-1, 1]
    expect(min).toBeGreaterThan(-2);
    expect(max).toBeLessThan(2);
  });

  it('is not identical to Perlin for the same inputs', () => {
    const simplex = createSimplexNoise2D(42);
    const perlin = new PerlinNoise(42);

    // Simplex and Perlin should produce different values
    const simplexVal = simplex(0.5, 0.5);
    const perlinVal = perlin.noise(0.5, 0.5);
    expect(simplexVal).not.toBeCloseTo(perlinVal, 5);
  });

  it('supports string seeds', () => {
    const noiseA = createSimplexNoise2D('hello');
    const noiseB = createSimplexNoise2D('hello');

    expect(noiseA(1.0, 2.0)).toBe(noiseB(1.0, 2.0));
  });

  it('varies with position (not constant)', () => {
    const noise = createSimplexNoise2D(42);
    const values = new Set<number>();

    for (let x = 0; x < 5; x++) {
      for (let y = 0; y < 5; y++) {
        values.add(noise(x * 0.5, y * 0.5));
      }
    }

    // Should produce multiple distinct values
    expect(values.size).toBeGreaterThan(5);
  });
});

describe('createSimplexNoise3D', () => {
  it('is deterministic for the same seed', () => {
    const noiseA = createSimplexNoise3D(42);
    const noiseB = createSimplexNoise3D(42);

    expect(noiseA(1.5, 2.3, 0.7)).toBe(noiseB(1.5, 2.3, 0.7));
    expect(noiseA(0.1, 0.7, 3.2)).toBe(noiseB(0.1, 0.7, 3.2));
  });

  it('returns bounded output', () => {
    const noise = createSimplexNoise3D(123);

    for (let x = -5; x <= 5; x += 0.7) {
      for (let y = -5; y <= 5; y += 0.7) {
        const v = noise(x, y, 0.5);
        expect(Number.isFinite(v)).toBe(true);
        expect(v).toBeGreaterThan(-2);
        expect(v).toBeLessThan(2);
      }
    }
  });

  it('varies with z parameter', () => {
    const noise = createSimplexNoise3D(42);
    const v1 = noise(1, 1, 0);
    const v2 = noise(1, 1, 1);
    expect(v1).not.toBe(v2);
  });
});
