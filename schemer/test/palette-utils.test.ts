import { describe, it, expect } from 'vitest';
import { parseHuesFromText, allocateOptimalHue } from '../src/lib/palette-utils.js';

describe('parseHuesFromText', () => {
  it('returns empty array for empty string', () => {
    expect(parseHuesFromText('')).toEqual([]);
  });

  it('returns empty array for whitespace-only input', () => {
    expect(parseHuesFromText('   \n\t  ')).toEqual([]);
  });

  it('parses a single hex color', () => {
    const result = parseHuesFromText('#3B82F6');
    expect(result.length).toBe(1);
    expect(result[0]!.hex).toBe('#3b82f6');
    expect(typeof result[0]!.H).toBe('number');
    expect(result[0]!.H >= 0 && result[0]!.H <= 360).toBe(true);
  });

  it('parses multiple hex colors separated by commas', () => {
    expect(parseHuesFromText('#3B82F6, #EF4444, #22C55E').length).toBe(3);
  });

  it('parses colors separated by spaces', () => {
    expect(parseHuesFromText('#3B82F6 #EF4444').length).toBe(2);
  });

  it('parses colors separated by semicolons', () => {
    expect(parseHuesFromText('#3B82F6; #EF4444').length).toBe(2);
  });

  it('parses mixed separators', () => {
    expect(parseHuesFromText('#3B82F6, #EF4444; #22C55E').length).toBe(3);
  });

  it('filters out near-neutral colors (very low chroma)', () => {
    expect(parseHuesFromText('#888888').length).toBe(0);
  });

  it('filters out black', () => {
    expect(parseHuesFromText('#000000').length).toBe(0);
  });

  it('filters out white', () => {
    expect(parseHuesFromText('#ffffff').length).toBe(0);
  });

  it('deduplicates hues within 15 degrees', () => {
    expect(parseHuesFromText('#3B82F6, #2563EB').length).toBe(1);
  });

  it('keeps hues that are more than 15 degrees apart', () => {
    expect(parseHuesFromText('#EF4444, #3B82F6').length).toBe(2);
  });

  it('returns rounded hue angles', () => {
    const result = parseHuesFromText('#3B82F6');
    expect(result[0]!.H).toBe(Math.round(result[0]!.H));
  });

  it('preserves order of first-seen hues', () => {
    const result = parseHuesFromText('#EF4444, #3B82F6, #22C55E');
    expect(result.length).toBe(3);
    expect(result[0]!.H < 50 || result[0]!.H > 340).toBe(true);
  });
});

describe('allocateOptimalHue', () => {
  it('returns 0 when no existing hues', () => {
    expect(allocateOptimalHue([])).toBe(0);
  });

  it('returns the angle farthest from a single existing hue', () => {
    expect(allocateOptimalHue([0])).toBe(180);
  });

  it('returns the midpoint between two opposite hues', () => {
    const result = allocateOptimalHue([0, 180]);
    expect(result === 90 || result === 270).toBe(true);
  });

  it('finds the gap between three evenly spaced hues', () => {
    const result = allocateOptimalHue([0, 120, 240]);
    expect([60, 180, 300]).toContain(result);
  });

  it('finds the largest gap when hues are uneven', () => {
    const result = allocateOptimalHue([10, 20]);
    expect(result).toBeGreaterThanOrEqual(180);
    expect(result).toBeLessThanOrEqual(200);
  });

  it('returns a value in [0, 360) range', () => {
    for (const hues of [[], [0], [90, 270], [10, 20, 30, 40, 50]]) {
      const result = allocateOptimalHue(hues);
      expect(result).toBeGreaterThanOrEqual(0);
      expect(result).toBeLessThan(360);
    }
  });

  it('result is always a multiple of step', () => {
    expect(allocateOptimalHue([45, 200], 5) % 5).toBe(0);
  });

  it('respects custom step granularity', () => {
    const result = allocateOptimalHue([0], 10);
    expect(result % 10).toBe(0);
    expect(result).toBe(180);
  });

  it('with step=1, can return any integer angle', () => {
    expect(allocateOptimalHue([0], 1)).toBe(180);
  });

  it('maximizes minimum distance (not just any gap)', () => {
    const result = allocateOptimalHue([0, 10, 350]);
    expect(result).toBeGreaterThanOrEqual(170);
    expect(result).toBeLessThanOrEqual(190);
  });

  it('with all positions taken at step resolution, still returns a value', () => {
    const all = Array.from({ length: 72 }, (_, i) => i * 5);
    const result = allocateOptimalHue(all, 5);
    expect(result).toBeGreaterThanOrEqual(0);
    expect(result).toBeLessThan(360);
  });
});
