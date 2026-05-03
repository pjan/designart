import { describe, expect, it } from 'vitest';
import { createRandomRoot, createRandomStream } from '../../src/lib/random/index.ts';

describe('createRandomStream', () => {
  it('produces repeatable values for the same seed', () => {
    const a = createRandomStream(123, 'test');
    const b = createRandomStream(123, 'test');

    expect(Array.from({ length: 8 }, () => a.next())).toEqual(
      Array.from({ length: 8 }, () => b.next()),
    );
  });

  it('supports range helpers', () => {
    const rng = createRandomStream(5, 'ranges');

    for (let i = 0; i < 100; i++) {
      const unit = rng.next();
      const float = rng.float(10, 20);
      const int = rng.int(3, 7);
      expect(unit).toBeGreaterThanOrEqual(0);
      expect(unit).toBeLessThan(1);
      expect(float).toBeGreaterThanOrEqual(10);
      expect(float).toBeLessThan(20);
      expect(Number.isInteger(int)).toBe(true);
      expect(int).toBeGreaterThanOrEqual(3);
      expect(int).toBeLessThanOrEqual(7);
    }
  });

  it('supports bool and percent without ambiguity', () => {
    const rng = createRandomStream(1, 'boolean');

    expect(rng.bool(0)).toBe(false);
    expect(rng.bool(1)).toBe(true);
    expect(rng.percent(0)).toBe(false);
    expect(rng.percent(100)).toBe(true);
  });

  it('supports choice, weighted, and shuffle', () => {
    const rng = createRandomStream(10, 'selection');
    const values = ['a', 'b', 'c'] as const;

    expect(values).toContain(rng.choice(values));
    expect(rng.weighted([
      { value: 'never', weight: 0 },
      { value: 'always', weight: 1 },
    ])).toBe('always');

    const original = [1, 2, 3, 4, 5];
    const shuffled = rng.shuffle(original);
    expect(original).toEqual([1, 2, 3, 4, 5]);
    expect([...shuffled].sort()).toEqual(original);
  });

  it('supports deterministic gaussian samples', () => {
    const a = createRandomStream(44, 'gaussian');
    const b = createRandomStream(44, 'gaussian');

    expect([a.gaussian(), a.gaussian(), a.gaussian()]).toEqual([
      b.gaussian(),
      b.gaussian(),
      b.gaussian(),
    ]);
  });
});

describe('createRandomRoot', () => {
  it('derives independent streams by label', () => {
    const root = createRandomRoot(777, { algorithm: 'test' });
    const shape = root.stream('shape');
    const texture = root.stream('texture');
    const textureBefore = texture.next();

    for (let i = 0; i < 20; i++) shape.next();

    const freshTexture = root.stream('texture');
    expect(textureBefore).toBe(freshTexture.next());
  });

  it('forks streams without sharing state with the parent stream', () => {
    const parent = createRandomStream(77, 'parent');
    const child = parent.fork('child');
    const childFirst = child.next();

    for (let i = 0; i < 20; i++) parent.next();

    expect(parent.fork('child').next()).toBe(childFirst);
  });
});
