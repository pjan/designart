import { describe, expect, it } from 'vitest';
import { createHashFromSeed, DualHashRandom } from '../../../src/lib/algorithms/trichro/prng.ts';

describe('createHashFromSeed', () => {
  it('creates a deterministic 64-nibble hash', () => {
    const hash = createHashFromSeed(12345);
    expect(hash).toMatch(/^0x[a-f0-9]{64}$/);
    expect(createHashFromSeed(12345)).toBe(hash);
  });
});

describe('DualHashRandom', () => {
  it('is deterministic for the same hash', () => {
    const a = new DualHashRandom(createHashFromSeed(98765));
    const b = new DualHashRandom(createHashFromSeed(98765));
    expect([a.dec(), a.dec(), a.dec(), a.dec()]).toEqual([b.dec(), b.dec(), b.dec(), b.dec()]);
  });

  it('supports weightedChoice deterministically', () => {
    const a = new DualHashRandom(createHashFromSeed(1));
    const b = new DualHashRandom(createHashFromSeed(1));
    const picksA = [
      a.weightedChoice([1, 'a'], [2, 'b']),
      a.weightedChoice([1, 'a'], [2, 'b']),
      a.weightedChoice([1, 'a'], [2, 'b']),
    ];
    const picksB = [
      b.weightedChoice([1, 'a'], [2, 'b']),
      b.weightedChoice([1, 'a'], [2, 'b']),
      b.weightedChoice([1, 'a'], [2, 'b']),
    ];
    expect(picksA).toEqual(picksB);
  });
});
