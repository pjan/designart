import { describe, it, expect } from 'vitest';
import { createRng } from '../../src/lib/core/rng.ts';

describe('createRng', () => {
  it('returns an Rng instance', () => {
    const rng = createRng(42);
    expect(rng).toBeDefined();
  });
});

describe('Rng.next', () => {
  it('returns a value in [0, 1)', () => {
    const rng = createRng(1);
    for (let i = 0; i < 100; i++) {
      const v = rng.next();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it('produces the same sequence for the same seed', () => {
    const a = createRng(99);
    const b = createRng(99);
    for (let i = 0; i < 20; i++) {
      expect(a.next()).toBe(b.next());
    }
  });

  it('produces different sequences for different seeds', () => {
    const a = createRng(1);
    const b = createRng(2);
    const results = Array.from({ length: 10 }, () => [a.next(), b.next()]);
    const allSame = results.every(([x, y]) => x === y);
    expect(allSame).toBe(false);
  });
});

describe('Rng.reset', () => {
  it('replays the same sequence after reset', () => {
    const rng = createRng(7);
    const first = Array.from({ length: 10 }, () => rng.next());
    rng.reset();
    const second = Array.from({ length: 10 }, () => rng.next());
    expect(first).toEqual(second);
  });
});

describe('Rng.random', () => {
  it('random() returns values in [0, 1)', () => {
    const rng = createRng(1);
    for (let i = 0; i < 50; i++) {
      const v = rng.random();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it('random(max) returns values in [0, max)', () => {
    const rng = createRng(1);
    for (let i = 0; i < 50; i++) {
      const v = rng.random(10);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(10);
    }
  });

  it('random(min, max) returns values in [min, max)', () => {
    const rng = createRng(1);
    for (let i = 0; i < 50; i++) {
      const v = rng.random(5, 15);
      expect(v).toBeGreaterThanOrEqual(5);
      expect(v).toBeLessThan(15);
    }
  });
});

describe('Rng.randomInt', () => {
  it('returns integers only', () => {
    const rng = createRng(1);
    for (let i = 0; i < 50; i++) {
      const v = rng.randomInt(0, 10);
      expect(Number.isInteger(v)).toBe(true);
    }
  });

  it('returns values in [min, max] inclusive', () => {
    const rng = createRng(1);
    const results = new Set<number>();
    for (let i = 0; i < 500; i++) {
      results.add(rng.randomInt(3, 7));
    }
    // All values in range
    for (const v of results) {
      expect(v).toBeGreaterThanOrEqual(3);
      expect(v).toBeLessThanOrEqual(7);
    }
    // Max should be reachable (inclusive)
    expect(results.has(7)).toBe(true);
    expect(results.has(3)).toBe(true);
  });
});
