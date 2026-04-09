import { describe, it, expect } from 'vitest';
import {
  srgbToLinear,
  linearToSrgb,
  hexToSrgb,
  srgbToHex,
  srgbToLinearRgb,
  linearRgbToSrgb,
  linearRgbToOklab,
  oklabToLinearRgb,
  oklabToOklch,
  oklchToOklab,
  oklchToSrgb,
  srgbToOklch,
  oklchToHex,
  hexToOklch,
} from '../../src/lib/color/oklch.js';

const _DELTA = 1e-4;

describe('srgbToLinear / linearToSrgb', () => {
  it('converts 0 and 1 as identity', () => {
    expect(srgbToLinear(0)).toBe(0);
    expect(srgbToLinear(1)).toBeCloseTo(1, 5);
    expect(linearToSrgb(0)).toBe(0);
    expect(linearToSrgb(1)).toBeCloseTo(1, 5);
  });

  it('is inverse of each other', () => {
    const values = [0.1, 0.5, 0.8];
    for (const v of values) {
      expect(linearToSrgb(srgbToLinear(v))).toBeCloseTo(v, 4);
    }
  });

  it('uses linear segment below 0.04045', () => {
    expect(srgbToLinear(0.04045)).toBeCloseTo(0.04045 / 12.92, 6);
  });
});

describe('hexToSrgb / srgbToHex', () => {
  it('converts black', () => {
    expect(hexToSrgb('#000000')).toEqual([0, 0, 0]);
    expect(srgbToHex([0, 0, 0])).toBe('#000000');
  });

  it('converts white', () => {
    expect(hexToSrgb('#ffffff')).toEqual([1, 1, 1]);
    expect(srgbToHex([1, 1, 1])).toBe('#ffffff');
  });

  it('converts red', () => {
    expect(hexToSrgb('#ff0000')).toEqual([1, 0, 0]);
    expect(srgbToHex([1, 0, 0])).toBe('#ff0000');
  });

  it('round-trips a hex value', () => {
    expect(srgbToHex(hexToSrgb('#3a7bd5'))).toBe('#3a7bd5');
  });

  it('clamps out-of-range values', () => {
    expect(srgbToHex([-0.1, 1.1, 0.5])).toBe('#00ff80');
  });

  it('strips leading #', () => {
    expect(hexToSrgb('ff0000')).toEqual([1, 0, 0]);
  });
});

describe('srgbToLinearRgb / linearRgbToSrgb', () => {
  it('applies gamma per channel', () => {
    const srgb: [number, number, number] = [0.5, 0.5, 0.5];
    const lrgb = srgbToLinearRgb(srgb);
    expect(lrgb[0]).toBeCloseTo(srgbToLinear(0.5), 6);
    expect(lrgb[1]).toBeCloseTo(srgbToLinear(0.5), 6);
    expect(lrgb[2]).toBeCloseTo(srgbToLinear(0.5), 6);
  });

  it('round-trips', () => {
    const srgb: [number, number, number] = [0.2, 0.5, 0.9];
    const result = linearRgbToSrgb(srgbToLinearRgb(srgb));
    result.forEach((v, i) => expect(v).toBeCloseTo(srgb[i]!, 4));
  });
});

describe('linearRgbToOklab / oklabToLinearRgb', () => {
  it('white produces near-white L in Oklab', () => {
    const lab = linearRgbToOklab([1, 1, 1]);
    expect(lab[0]).toBeCloseTo(1, 4);
    expect(lab[1]).toBeCloseTo(0, 4);
    expect(lab[2]).toBeCloseTo(0, 4);
  });

  it('black produces [0, 0, 0] in Oklab', () => {
    const lab = linearRgbToOklab([0, 0, 0]);
    expect(lab[0]).toBeCloseTo(0, 6);
    expect(lab[1]).toBeCloseTo(0, 6);
    expect(lab[2]).toBeCloseTo(0, 6);
  });

  it('round-trips', () => {
    const lrgb: [number, number, number] = [0.4, 0.1, 0.9];
    const result = oklabToLinearRgb(linearRgbToOklab(lrgb));
    result.forEach((v, i) => expect(v).toBeCloseTo(lrgb[i]!, 4));
  });
});

describe('oklabToOklch / oklchToOklab', () => {
  it('converts achromatic (a=b=0) to C=0', () => {
    const [L, C] = oklabToOklch([0.5, 0, 0]);
    expect(L).toBeCloseTo(0.5, 6);
    expect(C).toBeCloseTo(0, 6);
  });

  it('H is in [0, 360)', () => {
    const [, , H] = oklabToOklch([0.5, -0.1, -0.1]);
    expect(H).toBeGreaterThanOrEqual(0);
    expect(H).toBeLessThan(360);
  });

  it('round-trips', () => {
    const lab: [number, number, number] = [0.6, 0.1, -0.05];
    const result = oklchToOklab(oklabToOklch(lab));
    result.forEach((v, i) => expect(v).toBeCloseTo(lab[i]!, 4));
  });
});

describe('oklchToSrgb / srgbToOklch', () => {
  it('round-trips sRGB primaries approximately', () => {
    const colors: Array<[number, number, number]> = [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
      [1, 1, 1],
      [0, 0, 0],
    ];
    for (const rgb of colors) {
      const result = oklchToSrgb(srgbToOklch(rgb));
      result.forEach((v, i) => expect(v).toBeCloseTo(rgb[i]!, 3));
    }
  });
});

describe('oklchToHex / hexToOklch', () => {
  it('round-trips a hex color', () => {
    const hex = '#4a90e2';
    const result = srgbToHex(oklchToSrgb(hexToOklch(hex)));
    expect(result).toBe(hex);
  });

  it('oklchToHex white', () => {
    const [L, , H] = hexToOklch('#ffffff');
    expect(L).toBeCloseTo(1, 2);
    const result = oklchToHex([L, 0, H]);
    expect(result).toBe('#ffffff');
  });
});
