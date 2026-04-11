import { describe, it, expect } from 'vitest';
import LZString from 'lz-string';
import { encodeState, decodeState } from '../../src/lib/core/url-state.ts';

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
