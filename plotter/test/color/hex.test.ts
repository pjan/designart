import { describe, expect, it } from 'vitest';
import {
  grayscaleHex,
  hexToHsl01,
  hexToRgb01,
  hexToRgb255,
  hexToRgba01,
  hsl01ToHex,
  normalizeHex,
  rgb01ToHex,
  rgb255ToHex,
} from '../../src/lib/color/index.js';

describe('hex helpers', () => {
  it('normalizes short and long hex values', () => {
    expect(normalizeHex('#abc')).toBe('#aabbcc');
    expect(normalizeHex('AABBCC')).toBe('#aabbcc');
    expect(normalizeHex('#zzz')).toBeNull();
  });

  it('converts between hex and RGB units', () => {
    expect(hexToRgb255('#ff8000')).toEqual([255, 128, 0]);
    expect(hexToRgb01('#ff8000')).toEqual([1, 128 / 255, 0]);
    expect(rgb255ToHex([255, 128, 0])).toBe('#ff8000');
    expect(rgb01ToHex([1, 128 / 255, 0])).toBe('#ff8000');
  });

  it('converts hex to RGBA in normalized units', () => {
    expect(hexToRgba01('#336699', 0.5)).toEqual([0.2, 0.4, 0.6, 0.5]);
  });

  it('returns normalized HSL hue values', () => {
    expect(hexToHsl01('#ff0000')[0]).toBeCloseTo(0);
    expect(hexToHsl01('#00ff00')[0]).toBeCloseTo(1 / 3);
    expect(hexToHsl01('#0000ff')[0]).toBeCloseTo(2 / 3);
    expect(hexToHsl01('#00ff00')[1]).toBeCloseTo(1);
    expect(hexToHsl01('#00ff00')[2]).toBeCloseTo(0.5);
  });

  it('converts normalized HSL to hex', () => {
    expect(hsl01ToHex([0, 1, 0.5])).toBe('#ff0000');
    expect(hsl01ToHex([1 / 3, 1, 0.5])).toBe('#00ff00');
  });

  it('computes grayscale hex with luminance weights', () => {
    expect(grayscaleHex('#ffffff')).toBe('#ffffff');
    expect(grayscaleHex('#000000')).toBe('#000000');
    expect(grayscaleHex('#ff0000')).toBe('#4c4c4c');
  });
});
