import { describe, it, expect } from 'vitest';
import { ALGORITHMS, getAlgorithm } from '../../src/lib/algorithms/index.ts';

describe('ALGORITHMS registry', () => {
  it('is empty by default', () => {
    expect(ALGORITHMS.length).toBe(0);
  });
});

describe('getAlgorithm', () => {
  it('returns undefined for an unknown id', () => {
    expect(getAlgorithm('does-not-exist')).toBeUndefined();
  });

  it('returns undefined for an empty string', () => {
    expect(getAlgorithm('')).toBeUndefined();
  });
});
