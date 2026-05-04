import { describe, expect, it } from 'vitest';
import {
  decodeSeed,
  encodeSeed,
  EXPLORE_TRAIT_META,
  traitsToParams,
  type KeepsakesTraits,
} from '../../../src/lib/algorithms/keepsakes/explore-spec.ts';

const baseTraits: KeepsakesTraits = {
  shape: 'Wedge',
  density: 'Medium',
  essence: 'Axial',
  palette: 'Serenity',
  condition: 'Chipped',
  intensity: 'Medium',
  radiation: 'Scattered',
  distribution: 'Layered',
};

describe('Keepsakes Explore traits', () => {
  it('uses the original public trait axes and values', () => {
    expect(EXPLORE_TRAIT_META.shape.values).toEqual([
      'Block',
      'Uncut',
      'Pylon',
      'Wedge',
      'Cut',
      'Orb',
      'Sculpted',
    ]);
    expect(EXPLORE_TRAIT_META.essence.values).toContain('Axial');
    expect(EXPLORE_TRAIT_META.palette.values).toContain('Serenity');
    expect(EXPLORE_TRAIT_META.distribution.values).toEqual(['Layered', 'Encapsulated']);
  });

  it('keeps expert-only shapes out of Explore traits', () => {
    expect(EXPLORE_TRAIT_META.shape.values).not.toContain('Crystal');
    expect(EXPLORE_TRAIT_META.shape.values).not.toContain('USDC Plate');
  });

  it('keeps expert-only radiation values out of Explore traits', () => {
    expect(EXPLORE_TRAIT_META.radiation.values).not.toContain('Orbit');
    expect(EXPLORE_TRAIT_META.radiation.values).not.toContain('Corona');
    expect(EXPLORE_TRAIT_META.radiation.values).not.toContain('Flare');
    expect(EXPLORE_TRAIT_META.radiation.values).not.toContain('Halo');
    expect(EXPLORE_TRAIT_META.radiation.values).not.toContain('Fallout');
    expect(EXPLORE_TRAIT_META.radiation.values).not.toContain('Radial');
  });

  it('roundtrips seed encoding', () => {
    const seed = encodeSeed(baseTraits, 321);
    expect(decodeSeed(seed)).toMatchObject({
      ...baseTraits,
      entropy: 321,
      version: 0,
    });
  });

  it('maps the sample CollectionView trait set to params', () => {
    const params = traitsToParams({ ...baseTraits, entropy: 10 });
    expect(params.structure?.shape).toBe('Wedge');
    expect(params.condition?.mode).toBe('Chipped');
    expect(params.essence?.style).toBe('Axial');
    expect(params.palette?.activePaletteName).toBe('Serenity');
    expect(params.residue?.density).toBe('Medium');
    expect(params.residue?.intensity).toBe('Medium');
    expect(params.residue?.radiation).toBe('Scattered');
    expect(params.essence?.distribution).toBe('Layered');
  });

  it('normalizes Solid condition to no erosion', () => {
    const params = traitsToParams({ ...baseTraits, condition: 'Solid', entropy: 0 });
    expect(params.condition?.erosionThreshold).toBe(1);
  });

  it('changing only Palette does not perturb non-palette domain seeds', () => {
    const a = traitsToParams({ ...baseTraits, palette: 'Serenity', entropy: 42 });
    const b = traitsToParams({ ...baseTraits, palette: 'Arrakis', entropy: 42 });

    expect(b.structure?.seed).toBe(a.structure?.seed);
    expect(b.condition?.seed).toBe(a.condition?.seed);
    expect(b.essence?.seed).toBe(a.essence?.seed);
    expect(b.residue?.seed).toBe(a.residue?.seed);
    expect(b.material?.seed).toBe(a.material?.seed);
    expect(b.palette?.seed).not.toBe(a.palette?.seed);
  });

  it('changing only residue traits does not perturb core scene domain seeds', () => {
    const a = traitsToParams({ ...baseTraits, radiation: 'Directed', entropy: 42 });
    const b = traitsToParams({ ...baseTraits, radiation: 'Erratic', entropy: 42 });

    expect(b.structure?.seed).toBe(a.structure?.seed);
    expect(b.condition?.seed).toBe(a.condition?.seed);
    expect(b.essence?.seed).toBe(a.essence?.seed);
    expect(b.palette?.seed).toBe(a.palette?.seed);
    expect(b.residue?.seed).not.toBe(a.residue?.seed);
  });
});
