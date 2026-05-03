import { describe, expect, it } from 'vitest';
import { weightedRejectionPoints } from '../../src/lib/sampling';
import { scalarFieldFromSampler } from '../../src/lib/scalarfield';
import { TestRng, bounds, expectInBounds } from './helpers';

describe('weightedRejectionPoints', () => {
  it('accepts deterministic points from a scalar field', () => {
    const result = weightedRejectionPoints({
      bounds,
      count: 5,
      maxAttempts: 50,
      field: scalarFieldFromSampler(() => 1, { kind: 'formula', rangeKind: 'unit' }),
    }, { rng: new TestRng(4) });
    expect(result.points).toHaveLength(5);
    expect(result.rejected).toBe(0);
    expect(result.terminatedBy).toBe('count');
    result.points.forEach(expectInBounds);
  });

  it('reports maxAttempts when acceptance is impossible', () => {
    const result = weightedRejectionPoints({
      bounds,
      count: 5,
      maxAttempts: 7,
      field: scalarFieldFromSampler(() => 0, { kind: 'formula', rangeKind: 'unit' }),
    }, { rng: new TestRng(4) });
    expect(result.points).toHaveLength(0);
    expect(result.attempts).toBe(7);
    expect(result.rejected).toBe(7);
    expect(result.terminatedBy).toBe('maxAttempts');
  });
});

