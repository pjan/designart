import { describe, it, expect } from 'vitest';
import {
  oklchArrayToObj,
  oklchObjToArray,
  srgbToHsl,
  hslToSrgb,
  srgbToHsv,
  hsvToSrgb,
  linearRgbToXyz,
  xyzToLinearRgb,
  xyzToLab,
  labToXyz,
  labToLch,
  lchToLab,
  srgbToLab,
  labToSrgb,
  srgbToLch,
  lchToSrgb,
} from '../../src/lib/color/convert.js';

describe('oklchArrayToObj / oklchObjToArray', () => {
  it('converts array to object', () => {
    expect(oklchArrayToObj([0.6, 0.12, 250])).toEqual({ l: 0.6, c: 0.12, h: 250 });
  });

  it('converts object to array', () => {
    expect(oklchObjToArray({ l: 0.6, c: 0.12, h: 250 })).toEqual([0.6, 0.12, 250]);
  });

  it('round-trips', () => {
    const arr: [number, number, number] = [0.5, 0.1, 180];
    expect(oklchObjToArray(oklchArrayToObj(arr))).toEqual(arr);
  });
});

describe('srgbToHsl / hslToSrgb', () => {
  it('converts white', () => {
    const hsl = srgbToHsl([1, 1, 1]);
    expect(hsl.l).toBeCloseTo(100, 1);
    expect(hsl.s).toBeCloseTo(0, 1);
  });

  it('converts black', () => {
    const hsl = srgbToHsl([0, 0, 0]);
    expect(hsl.l).toBeCloseTo(0, 1);
  });

  it('converts red', () => {
    const hsl = srgbToHsl([1, 0, 0]);
    expect(hsl.h).toBeCloseTo(0, 1);
    expect(hsl.s).toBeCloseTo(100, 1);
    expect(hsl.l).toBeCloseTo(50, 1);
  });

  it('round-trips', () => {
    const srgb: [number, number, number] = [0.2, 0.6, 0.8];
    const result = hslToSrgb(srgbToHsl(srgb));
    result.forEach((v, i) => expect(v).toBeCloseTo(srgb[i]!, 4));
  });

  it('achromatic returns s=0', () => {
    const result = hslToSrgb({ h: 0, s: 0, l: 50 });
    expect(result[0]).toBeCloseTo(result[1], 4);
    expect(result[1]).toBeCloseTo(result[2], 4);
  });
});

describe('srgbToHsv / hsvToSrgb', () => {
  it('converts white', () => {
    const hsv = srgbToHsv([1, 1, 1]);
    expect(hsv.v).toBeCloseTo(100, 1);
    expect(hsv.s).toBeCloseTo(0, 1);
  });

  it('converts black', () => {
    const hsv = srgbToHsv([0, 0, 0]);
    expect(hsv.v).toBeCloseTo(0, 1);
    expect(hsv.s).toBeCloseTo(0, 1);
  });

  it('converts red', () => {
    const hsv = srgbToHsv([1, 0, 0]);
    expect(hsv.h).toBeCloseTo(0, 1);
    expect(hsv.s).toBeCloseTo(100, 1);
    expect(hsv.v).toBeCloseTo(100, 1);
  });

  it('round-trips', () => {
    const srgb: [number, number, number] = [0.3, 0.7, 0.4];
    const result = hsvToSrgb(srgbToHsv(srgb));
    result.forEach((v, i) => expect(v).toBeCloseTo(srgb[i]!, 4));
  });

  it('achromatic: s=0 produces gray', () => {
    const result = hsvToSrgb({ h: 0, s: 0, v: 50 });
    expect(result[0]).toBeCloseTo(0.5, 4);
    expect(result[1]).toBeCloseTo(0.5, 4);
    expect(result[2]).toBeCloseTo(0.5, 4);
  });
});

describe('linearRgbToXyz / xyzToLinearRgb', () => {
  it('white maps to near D65 white point', () => {
    const xyz = linearRgbToXyz([1, 1, 1]);
    expect(xyz[0]).toBeCloseTo(0.95047, 3);
    expect(xyz[1]).toBeCloseTo(1.0, 3);
    expect(xyz[2]).toBeCloseTo(1.08883, 3);
  });

  it('black maps to [0,0,0]', () => {
    const xyz = linearRgbToXyz([0, 0, 0]);
    expect(xyz[0]).toBeCloseTo(0, 6);
    expect(xyz[1]).toBeCloseTo(0, 6);
    expect(xyz[2]).toBeCloseTo(0, 6);
  });

  it('round-trips', () => {
    const lrgb: [number, number, number] = [0.4, 0.2, 0.8];
    const result = xyzToLinearRgb(linearRgbToXyz(lrgb));
    result.forEach((v, i) => expect(v).toBeCloseTo(lrgb[i]!, 4));
  });
});

describe('xyzToLab / labToXyz', () => {
  it('white maps to L=100', () => {
    const lab = xyzToLab([0.95047, 1.0, 1.08883]);
    expect(lab.L).toBeCloseTo(100, 2);
    expect(lab.a).toBeCloseTo(0, 2);
    expect(lab.b).toBeCloseTo(0, 2);
  });

  it('black maps to L=0', () => {
    const lab = xyzToLab([0, 0, 0]);
    expect(lab.L).toBeCloseTo(0, 2);
  });

  it('round-trips', () => {
    const xyz: [number, number, number] = [0.4, 0.3, 0.5];
    const result = labToXyz(xyzToLab(xyz));
    result.forEach((v, i) => expect(v).toBeCloseTo(xyz[i]!, 4));
  });
});

describe('labToLch / lchToLab', () => {
  it('achromatic a=b=0 gives C=0', () => {
    const lch = labToLch({ L: 50, a: 0, b: 0 });
    expect(lch.C).toBeCloseTo(0, 6);
    expect(lch.L).toBe(50);
  });

  it('H is in [0,360)', () => {
    const lch = labToLch({ L: 50, a: -10, b: -10 });
    expect(lch.H).toBeGreaterThanOrEqual(0);
    expect(lch.H).toBeLessThan(360);
  });

  it('round-trips', () => {
    const lab = { L: 60, a: 20, b: -15 };
    const result = lchToLab(labToLch(lab));
    expect(result.L).toBeCloseTo(lab.L, 4);
    expect(result.a).toBeCloseTo(lab.a, 4);
    expect(result.b).toBeCloseTo(lab.b, 4);
  });
});

describe('srgbToLab / labToSrgb', () => {
  it('white gives L≈100', () => {
    const lab = srgbToLab([1, 1, 1]);
    expect(lab.L).toBeCloseTo(100, 1);
  });

  it('black gives L≈0', () => {
    const lab = srgbToLab([0, 0, 0]);
    expect(lab.L).toBeCloseTo(0, 1);
  });

  it('round-trips', () => {
    const srgb: [number, number, number] = [0.5, 0.3, 0.7];
    const result = labToSrgb(srgbToLab(srgb));
    result.forEach((v, i) => expect(v).toBeCloseTo(srgb[i]!, 3));
  });
});

describe('srgbToLch / lchToSrgb', () => {
  it('white gives L≈100, C≈0', () => {
    const lch = srgbToLch([1, 1, 1]);
    expect(lch.L).toBeCloseTo(100, 1);
    expect(lch.C).toBeCloseTo(0, 1);
  });

  it('round-trips', () => {
    const srgb: [number, number, number] = [0.8, 0.2, 0.4];
    const result = lchToSrgb(srgbToLch(srgb));
    result.forEach((v, i) => expect(v).toBeCloseTo(srgb[i]!, 3));
  });
});
