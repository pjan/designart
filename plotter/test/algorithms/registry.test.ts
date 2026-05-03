import { describe, it, expect } from 'vitest';
import { ALGORITHMS, getAlgorithm, registerAlgorithm } from '../../src/lib/algorithms/index.ts';
import type { Algorithm } from '../../src/lib/algorithms/types.ts';

describe('ALGORITHMS registry', () => {
  it('registers algorithms and exposes them through getAlgorithm', () => {
    const before = ALGORITHMS.length;
    const algorithm = {
      id: 'test-algorithm',
      name: 'Test Algorithm',
      icon: {},
      createParamStore: () => ({}),
      serializeParams: () => '',
      deserializeParams: () => ({}),
      ExpertPanel: {},
      createSketch: () => ({ destroy: () => {} }),
    } as unknown as Algorithm;

    registerAlgorithm(algorithm);

    expect(ALGORITHMS.length).toBe(before + 1);
    expect(getAlgorithm('test-algorithm')).toBe(algorithm);
  });

  it('returns undefined for unknown ids', () => {
    expect(getAlgorithm('does-not-exist')).toBeUndefined();
  });
});
