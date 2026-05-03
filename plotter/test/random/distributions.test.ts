import { describe, expect, it } from 'vitest';
import {
  categorical,
  createRandomStream,
  exponential,
  logNormal,
  normal,
  power,
  sampleWithoutReplacement,
  triangular,
  weightedIndex,
} from '../../src/lib/random/index.ts';

describe('random distribution helpers', () => {
  it('are deterministic for the same stream seed and label', () => {
    const a = createRandomStream(123, 'distributions');
    const b = createRandomStream(123, 'distributions');

    const sample = (rng: ReturnType<typeof createRandomStream>) => [
      triangular(rng, { min: -1, max: 1, mode: 0.25 }),
      power(rng, { min: 2, max: 8, exponent: 2.5 }),
      exponential(rng, { lambda: 1.7 }),
      normal(rng, { mean: 10, stdDev: 2 }),
      logNormal(rng, { mean: -0.3, stdDev: 0.4 }),
      weightedIndex(rng, [1, 2, 3]),
      categorical(rng, [
        { value: 'a', weight: 2 },
        { value: 'b', weight: 1 },
      ]),
      ...sampleWithoutReplacement(rng, [1, 2, 3, 4], 3),
    ];

    expect(sample(a)).toEqual(sample(b));
  });

  it('keeps bounded distributions inside the requested range', () => {
    const rng = createRandomStream(7, 'ranges');

    for (let i = 0; i < 250; i++) {
      const tri = triangular(rng, { min: 10, max: 20, mode: 14 });
      const pow = power(rng, { min: -5, max: 5, exponent: 0.5 });
      expect(tri).toBeGreaterThanOrEqual(10);
      expect(tri).toBeLessThanOrEqual(20);
      expect(pow).toBeGreaterThanOrEqual(-5);
      expect(pow).toBeLessThanOrEqual(5);
    }
  });

  it('samples positive-only distributions', () => {
    const rng = createRandomStream(9, 'positive');

    for (let i = 0; i < 100; i++) {
      expect(exponential(rng, { lambda: 2 })).toBeGreaterThanOrEqual(0);
      expect(logNormal(rng, { mean: 0, stdDev: 0.5 })).toBeGreaterThan(0);
    }
  });

  it('supports deterministic selection helpers', () => {
    const rng = createRandomStream(3, 'selection');

    expect(weightedIndex(rng, [0, 0, 5])).toBe(2);
    expect(categorical(rng, [
      { value: 'never', weight: 0 },
      { value: 'always', weight: 1 },
    ])).toBe('always');

    const values = ['a', 'b', 'c', 'd'];
    const subset = sampleWithoutReplacement(rng, values, 3);
    expect(subset).toHaveLength(3);
    expect(new Set(subset).size).toBe(3);
    expect(subset.every((value) => values.includes(value))).toBe(true);
  });

  it('rejects invalid distribution inputs', () => {
    const rng = createRandomStream(1, 'invalid');

    expect(() => triangular(rng, { min: 1, max: 0 })).toThrow(/max/);
    expect(() => triangular(rng, { min: 0, max: 1, mode: 2 })).toThrow(/mode/);
    expect(() => power(rng, { exponent: 0 })).toThrow(/exponent/);
    expect(() => exponential(rng, { lambda: 0 })).toThrow(/lambda/);
    expect(() => normal(rng, { stdDev: -1 })).toThrow(/stdDev/);
    expect(() => weightedIndex(rng, [])).toThrow(/weight/);
    expect(() => sampleWithoutReplacement(rng, [1, 2], 3)).toThrow(/values.length/);
  });
});
