import { describe, expect, it } from 'vitest';
import {
  RANDOM_DERIVATION_VERSION,
  deriveOwnedSeeds,
  deriveSeed,
  normalizeSeed,
} from '../../src/lib/random/index.ts';

describe('normalizeSeed', () => {
  it('normalizes finite numbers to unsigned 32-bit integers', () => {
    expect(normalizeSeed(42.9)).toBe(42);
    expect(normalizeSeed(-1)).toBe(0xffffffff);
  });

  it('rejects non-finite numeric seeds', () => {
    expect(() => normalizeSeed(Number.NaN)).toThrow(/finite/);
    expect(() => normalizeSeed(Infinity)).toThrow(/finite/);
  });

  it('normalizes strings deterministically', () => {
    expect(normalizeSeed('designart')).toBe(normalizeSeed('designart'));
    expect(normalizeSeed('designart')).not.toBe(normalizeSeed('Designart'));
  });
});

describe('deriveSeed', () => {
  it('exposes the derivation version', () => {
    expect(RANDOM_DERIVATION_VERSION).toBe(1);
  });

  it('is deterministic for the same parent seed and label', () => {
    expect(deriveSeed(123, 'geometry')).toBe(deriveSeed(123, 'geometry'));
  });

  it('produces different seeds for different labels', () => {
    expect(deriveSeed(123, 'geometry')).not.toBe(deriveSeed(123, 'palette'));
  });

  it('uses label-based versioning', () => {
    expect(deriveSeed(123, 'geometry')).not.toBe(deriveSeed(123, 'geometry.v2'));
  });
});

describe('deriveOwnedSeeds', () => {
  it('derives a complete immutable seed map', () => {
    const labels = {
      geometry: 'geometry',
      palette: 'palette',
      texture: 'texture',
    } as const;

    const seeds = deriveOwnedSeeds(99, labels);

    expect(Object.keys(seeds)).toEqual(['geometry', 'palette', 'texture']);
    expect(seeds.geometry).toBe(deriveSeed(99, 'geometry'));
    expect(seeds.palette).toBe(deriveSeed(99, 'palette'));
    expect(seeds.texture).toBe(deriveSeed(99, 'texture'));
  });
});
