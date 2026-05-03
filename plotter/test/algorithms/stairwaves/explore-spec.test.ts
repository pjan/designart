import { describe, expect, it } from 'vitest';
import {
  decodeSeed,
  encodeSeed,
  EXPLORE_TRAIT_META,
  traitsToParams,
  type StairwavesTraits,
} from '../../../src/lib/algorithms/stairwaves/explore-spec.ts';

const baseTraits: StairwavesTraits = {
  waveCount: 'Medium',
  turbulence: 'Medium',
  palette: 'Sand & Sea',
  unevenSurface: 'FALSE',
  outline: 'TRUE',
};

describe('Stairwaves Explore traits', () => {
  it('uses the original public traits plus approved outline trait', () => {
    expect(EXPLORE_TRAIT_META.waveCount.values).toEqual(['Low', 'Medium', 'High']);
    expect(EXPLORE_TRAIT_META.turbulence.values).toEqual(['Low', 'Medium', 'High']);
    expect(EXPLORE_TRAIT_META.palette.values).toContain('Sand & Sea');
    expect(EXPLORE_TRAIT_META.unevenSurface.values).toEqual(['FALSE', 'TRUE']);
    expect(EXPLORE_TRAIT_META.outline.values).toEqual(['FALSE', 'TRUE']);
  });

  it('roundtrips seed encoding', () => {
    const seed = encodeSeed(baseTraits, 321);
    expect(decodeSeed(seed)).toMatchObject({
      ...baseTraits,
      entropy: 321,
      version: 0,
    });
  });

  it('maps traits to linked parameter ranges', () => {
    const params = traitsToParams({ ...baseTraits, entropy: 10 });
    expect(params.structure?.waveCount).toBe('Medium');
    expect(params.contour?.turbulence).toBe('Medium');
    expect(params.palette?.activePaletteName).toBe('Sand & Sea');
    expect(params.surface?.unevenSurface).toBe('FALSE');
    expect(params.outline?.enabled).toBe(true);
  });

  it('applies original Sand & Sea wave counts in Explore params', () => {
    const params = traitsToParams({
      ...baseTraits,
      palette: 'Sand & Sea',
      waveCount: 'High',
      entropy: 10,
    });
    expect(params.structure?.targetWaveCount).toBe(16);
  });

  it('enforces the source low wave-count uneven-surface rule', () => {
    const params = traitsToParams({
      ...baseTraits,
      waveCount: 'Low',
      unevenSurface: 'TRUE',
      entropy: 10,
    });
    expect(params.surface?.unevenSurface).toBe('FALSE');
  });

  it('changing only palette does not perturb geometry or surface seeds', () => {
    const a = traitsToParams({ ...baseTraits, palette: 'Sand & Sea', entropy: 42 });
    const b = traitsToParams({ ...baseTraits, palette: 'Rainbow', entropy: 42 });

    expect(b.structure?.seed).toBe(a.structure?.seed);
    expect(b.contour?.seed).toBe(a.contour?.seed);
    expect(b.outline?.seed).toBe(a.outline?.seed);
    expect(b.surface?.seed).toBe(a.surface?.seed);
    expect(b.material?.seed).toBe(a.material?.seed);
    expect(b.palette?.seed).not.toBe(a.palette?.seed);
  });

  it('changing only outline does not perturb band geometry seeds', () => {
    const a = traitsToParams({ ...baseTraits, outline: 'FALSE', entropy: 42 });
    const b = traitsToParams({ ...baseTraits, outline: 'TRUE', entropy: 42 });

    expect(b.structure?.seed).toBe(a.structure?.seed);
    expect(b.contour?.seed).toBe(a.contour?.seed);
    expect(b.palette?.seed).toBe(a.palette?.seed);
    expect(b.surface?.seed).toBe(a.surface?.seed);
    expect(b.outline?.seed).not.toBe(a.outline?.seed);
  });
});
