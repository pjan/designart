import { describe, expect, it } from 'vitest';
import {
  Sfc32,
  createRandomRoot,
  createRandomStream,
  deriveSeed,
  normalizeSeed,
  shuffle,
  weightedChoice,
} from '../../src/lib/random/index.ts';

describe('random public API', () => {
  it('exports deterministic stream and distribution helpers', () => {
    expect(typeof Sfc32).toBe('function');
    expect(typeof createRandomRoot).toBe('function');
    expect(typeof createRandomStream).toBe('function');
    expect(typeof normalizeSeed).toBe('function');
    expect(typeof deriveSeed).toBe('function');
    expect(typeof shuffle).toBe('function');
    expect(typeof weightedChoice).toBe('function');
  });
});
