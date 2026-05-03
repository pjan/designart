import { describe, expect, it } from 'vitest';
import {
  halton,
  haltonPoints,
  jitteredR2Points,
  r2Point,
  r2Points,
} from '../../src/lib/sampling';
import { TestRng, bounds, expectInBounds } from './helpers';

describe('low-discrepancy sequences', () => {
  it('computes Halton values', () => {
    expect(halton(1, 2)).toBeCloseTo(0.5);
    expect(halton(2, 2)).toBeCloseTo(0.25);
    expect(halton(3, 2)).toBeCloseTo(0.75);
  });

  it('creates deterministic Halton points with explicit or rng offsets', () => {
    const explicit = haltonPoints({ bounds, count: 3, offset: { x: 0, y: 0 } });
    expect(explicit).toHaveLength(3);
    explicit.forEach(expectInBounds);

    const a = haltonPoints({ bounds, count: 3 }, { rng: new TestRng(9) });
    const b = haltonPoints({ bounds, count: 3 }, { rng: new TestRng(9) });
    expect(a).toEqual(b);
  });

  it('creates deterministic R2 points without runtime', () => {
    expect(r2Point(1).x).toBeGreaterThan(0);
    const a = r2Points({ bounds, count: 5 });
    const b = r2Points({ bounds, count: 5 });
    expect(a).toEqual(b);
    a.forEach(expectInBounds);
  });

  it('creates deterministic jittered R2 without RNG', () => {
    const plain = r2Points({ bounds, count: 5 });
    const jitteredA = jitteredR2Points({ bounds, count: 5 });
    const jitteredB = jitteredR2Points({ bounds, count: 5 });
    expect(jitteredA).toEqual(jitteredB);
    expect(jitteredA).not.toEqual(plain);
    jitteredA.forEach(expectInBounds);
  });
});

