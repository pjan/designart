import { describe, it, expect } from 'vitest';
import LZString from 'lz-string';
import {
  encodeState,
  decodeState,
  isExploreHash,
  decodeExploreHash,
  encodeExploreHash,
} from '../../src/lib/core/url-state.ts';

const SIMPLE_PARAMS = { seed: 42, width: 1500, mode: 'superBlocks' };

describe('encodeState', () => {
  it('returns a non-empty string', () => {
    const result = encodeState(SIMPLE_PARAMS);
    expect(result.length).toBeGreaterThan(0);
  });

  it('starts with #', () => {
    const result = encodeState(SIMPLE_PARAMS);
    expect(result.startsWith('#')).toBe(true);
  });

  it('contains only the compressed payload after #', () => {
    const result = encodeState(SIMPLE_PARAMS);
    // No algoId prefix, no &s= separator — just #<compressed>
    expect(result).not.toContain('&s=');
    expect(result.slice(1).length).toBeGreaterThan(0);
  });

  it('produces the same output for the same inputs', () => {
    const a = encodeState(SIMPLE_PARAMS);
    const b = encodeState(SIMPLE_PARAMS);
    expect(a).toBe(b);
  });
});

describe('decodeState', () => {
  it('roundtrips: decodeState(encodeState(...)) returns original params', () => {
    const encoded = encodeState(SIMPLE_PARAMS);
    const decoded = decodeState(encoded);
    expect(decoded).not.toBeNull();
    expect(decoded?.params).toEqual(SIMPLE_PARAMS);
  });

  it('roundtrips nested objects and arrays', () => {
    const params = {
      seed: 1,
      layers: [{ type: 'perlin', weight: 1 }],
      nested: { a: { b: true } },
    };
    const decoded = decodeState(encodeState(params));
    expect(decoded?.params).toEqual(params);
  });

  it('returns null for an empty string', () => {
    expect(decodeState('')).toBeNull();
  });

  it('returns null for just #', () => {
    expect(decodeState('#')).toBeNull();
  });

  it('returns null for malformed compressed data', () => {
    expect(decodeState('#!!!not-valid!!!')).toBeNull();
  });

  it('returns null when version is not 1', () => {
    const bad = LZString.compressToEncodedURIComponent(
      JSON.stringify({ v: 2, params: {} }),
    );
    expect(decodeState(`#${bad}`)).toBeNull();
  });

  it('returns null when params is not an object', () => {
    const bad = LZString.compressToEncodedURIComponent(
      JSON.stringify({ v: 1, params: 'not-an-object' }),
    );
    expect(decodeState(`#${bad}`)).toBeNull();
  });

  it('returns null when params is null', () => {
    const bad = LZString.compressToEncodedURIComponent(
      JSON.stringify({ v: 1, params: null }),
    );
    expect(decodeState(`#${bad}`)).toBeNull();
  });
});

// ─── Explore hash ────────────────────────────────────────────────────────────

describe('isExploreHash', () => {
  it('returns true for a valid integer hash', () => {
    expect(isExploreHash('#12345')).toBe(true);
    expect(isExploreHash('#0')).toBe(true);
    expect(isExploreHash('#536870912')).toBe(true);
  });

  it('returns false for LZ-string hashes', () => {
    const lz = encodeState({ seed: 42 });
    expect(isExploreHash(lz)).toBe(false);
  });

  it('returns false for empty or missing hash', () => {
    expect(isExploreHash('')).toBe(false);
    expect(isExploreHash('#')).toBe(false);
  });

  it('returns false for negative numbers', () => {
    expect(isExploreHash('#-1')).toBe(false);
  });

  it('returns false for non-numeric strings', () => {
    expect(isExploreHash('#abc')).toBe(false);
    expect(isExploreHash('#12.5')).toBe(false);
  });
});

describe('decodeExploreHash', () => {
  it('extracts seed from valid integer hash', () => {
    expect(decodeExploreHash('#12345')).toBe(12345);
    expect(decodeExploreHash('#0')).toBe(0);
    expect(decodeExploreHash('#536870912')).toBe(536870912);
  });

  it('returns null for LZ-string hashes', () => {
    const lz = encodeState({ seed: 42 });
    expect(decodeExploreHash(lz)).toBeNull();
  });

  it('returns null for empty or missing hash', () => {
    expect(decodeExploreHash('')).toBeNull();
    expect(decodeExploreHash('#')).toBeNull();
  });

  it('returns null for negative numbers', () => {
    expect(decodeExploreHash('#-1')).toBeNull();
  });

  it('returns null for non-integer strings', () => {
    expect(decodeExploreHash('#abc')).toBeNull();
    expect(decodeExploreHash('#12.5')).toBeNull();
  });
});

describe('encodeExploreHash', () => {
  it('produces #<seed> format', () => {
    expect(encodeExploreHash(12345)).toBe('#12345');
    expect(encodeExploreHash(0)).toBe('#0');
  });

  it('roundtrips with decodeExploreHash', () => {
    const seeds = [0, 1, 12345, 536870912, 1073741823];
    for (const seed of seeds) {
      expect(decodeExploreHash(encodeExploreHash(seed))).toBe(seed);
    }
  });
});
