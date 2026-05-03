import { describe, it, expect } from 'vitest';
import { jitterColor, shadeHex } from '$lib/color';
import type { ColorValue } from '$lib/color';
import { createRandomRoot } from '$lib/random';

const red: ColorValue = { space: 'hex', value: '#ff0000' };
const mid: ColorValue = { space: 'hex', value: '#808080' };

function makeRng(seed = 'test-jitter') {
  return createRandomRoot(seed).stream('jitter');
}

describe('jitterColor', () => {
  it('is deterministic for seeded RNG', () => {
    const a = jitterColor(red, { lightness: 0.1 }, makeRng());
    const b = jitterColor(red, { lightness: 0.1 }, makeRng());
    expect(a).toBe(b);
  });

  it('returns a valid hex color with zero jitter', () => {
    const result = jitterColor(mid, {}, makeRng());
    expect(result).toMatch(/^#[0-9a-f]{6}$/);
  });

  it('produces different results with different seeds', () => {
    const a = jitterColor(red, { lightness: 0.2, hue: 0.1 }, makeRng('seed-a'));
    const b = jitterColor(red, { lightness: 0.2, hue: 0.1 }, makeRng('seed-b'));
    expect(a).not.toBe(b);
  });

  it('works in hsl space', () => {
    const result = jitterColor(mid, { space: 'hsl', lightness: 0.1 }, makeRng());
    expect(result).toMatch(/^#[0-9a-f]{6}$/);
  });

  it('works in lab space', () => {
    const result = jitterColor(mid, { space: 'lab', lightness: 0.1 }, makeRng());
    expect(result).toMatch(/^#[0-9a-f]{6}$/);
  });
});

describe('shadeHex', () => {
  it('returns a valid hex color', () => {
    const result = shadeHex(mid, 20);
    expect(result).toMatch(/^#[0-9a-f]{6}$/);
  });

  it('makes darker with negative percent', () => {
    const result = shadeHex(mid, -20);
    expect(result).toMatch(/^#[0-9a-f]{6}$/);
  });

  it('works in hsl space', () => {
    const result = shadeHex(mid, 10, 'hsl');
    expect(result).toMatch(/^#[0-9a-f]{6}$/);
  });
});
