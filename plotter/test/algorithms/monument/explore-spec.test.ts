import { describe, expect, it } from 'vitest';
import {
  decodeSeed,
  encodeSeed,
  EXPLORE_TRAIT_META,
  randomTraits,
  replaceEntropy,
  traitsToParams,
  type MonumentTraits,
} from '../../../src/lib/algorithms/monument/explore-spec.ts';

const baseTraits: MonumentTraits = {
  tribute: 'Fidenza',
  orientation: 'Vertical',
  construction: 'Continuous',
  process: 'Endcaps',
  colorPlacement: 'By size',
  outline: 'Full',
  surface: 'Source',
};

describe('Monument Explore traits', () => {
  it('uses the approved Explore axes and all tribute slots', () => {
    expect(EXPLORE_TRAIT_META.tribute.values).toHaveLength(103);
    expect(EXPLORE_TRAIT_META.tribute.values).toContain('Fidenza');
    expect(EXPLORE_TRAIT_META.orientation.values).toEqual(['Vertical', 'Horizontal']);
    expect(EXPLORE_TRAIT_META.construction.values).toEqual([
      'Continuous',
      'Gapped',
      'Merged',
      'Alternating',
      'Symmetric',
    ]);
    expect(EXPLORE_TRAIT_META.process.values).toEqual(['Plain', 'Endcaps', 'Subdivision']);
    expect(EXPLORE_TRAIT_META.colorPlacement.values).toEqual(['By size', 'Consecutive', 'Scattered']);
    expect(EXPLORE_TRAIT_META.outline.values).toEqual(['Full', 'Partial']);
    expect(EXPLORE_TRAIT_META.surface.values).toEqual(['Light', 'Source', 'Worked']);
    expect(EXPLORE_TRAIT_META.tribute.values[37]).toBe('Trossets');
    expect(EXPLORE_TRAIT_META.tribute.values[38]).toBe('Fragments of an Infinite Field');
    expect(EXPLORE_TRAIT_META.tribute.values[46]).toBe('Jiometory No Compute');
    expect(EXPLORE_TRAIT_META.tribute.values[90]).toBe('Naïve');
    expect(EXPLORE_TRAIT_META.tribute.values[102]).toBe('Quine');
  });

  it('roundtrips seed encoding', () => {
    const seed = encodeSeed(baseTraits, 321);
    expect(decodeSeed(seed)).toMatchObject({
      ...baseTraits,
      entropy: 321,
      version: 0,
    });
  });

  it('replaces entropy without changing trait identity', () => {
    const seed = encodeSeed(baseTraits, 321);
    expect(decodeSeed(replaceEntropy(seed, 17))).toMatchObject({
      ...baseTraits,
      entropy: 17,
    });
  });

  it('preserves locked traits when randomizing', () => {
    const randomized = randomTraits(new Set(['tribute', 'outline']), baseTraits);
    expect(randomized.tribute).toBe(baseTraits.tribute);
    expect(randomized.outline).toBe(baseTraits.outline);
  });

  it('maps traits to independent parameter domains', () => {
    const a = traitsToParams({ ...baseTraits, tribute: 'Fidenza', entropy: 42 });
    const b = traitsToParams({ ...baseTraits, tribute: 'Ringers', entropy: 42 });
    expect(b.structure?.seed).toBe(a.structure?.seed);
    expect(b.process?.seed).toBe(a.process?.seed);
    expect(b.colorPlacement?.seed).toBe(a.colorPlacement?.seed);
    expect(b.outline?.seed).toBe(a.outline?.seed);
    expect(b.surface?.seed).toBe(a.surface?.seed);
    expect(b.palette?.seed).not.toBe(a.palette?.seed);
  });

  it('keeps color placement changes out of geometry seeds', () => {
    const a = traitsToParams({ ...baseTraits, colorPlacement: 'By size', entropy: 42 });
    const b = traitsToParams({ ...baseTraits, colorPlacement: 'Scattered', entropy: 42 });
    expect(b.structure?.seed).toBe(a.structure?.seed);
    expect(b.process?.seed).toBe(a.process?.seed);
    expect(b.colorPlacement?.seed).not.toBe(a.colorPlacement?.seed);
  });
});
