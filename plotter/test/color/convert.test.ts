import { describe, it, expect } from 'vitest';
import {
  hexToInternal,
  internalToHex,
  internalToSrgb,
  gradientOklch,
  gradientRgb,
  gradientHsl,
  gradientLch,
  gradientLab,
  gradientHueStrip,
  formatFooterText,
  computePopoverPosition,
  srgbToHsl,
  hslToSrgb,
  srgbToHsv,
  hsvToSrgb,
  srgbToLab,
  labToSrgb,
  srgbToLch,
  lchToSrgb,
  hsbToHex,
} from '../../src/lib/color/convert.js';
import type { ColorFormat } from '../../src/lib/color/convert.js';

// Note: parseColorToHex uses a canvas element and is browser-only — not tested here.

describe('hexToInternal / internalToHex roundtrip', () => {
  it('roundtrips #3b82f6', () => {
    const internal = hexToInternal('#3b82f6');
    expect(internal).toHaveProperty('l');
    expect(internal).toHaveProperty('c');
    expect(internal).toHaveProperty('h');
    expect(internalToHex(internal)).toBe('#3b82f6');
  });

  it('roundtrips #000000', () => {
    expect(internalToHex(hexToInternal('#000000'))).toBe('#000000');
  });

  it('roundtrips #ffffff', () => {
    expect(internalToHex(hexToInternal('#ffffff'))).toBe('#ffffff');
  });

  it('roundtrips a mid-gray', () => {
    expect(internalToHex(hexToInternal('#808080'))).toBe('#808080');
  });

  it('internal has l in [0,1], c >= 0, h in [0,360]', () => {
    const c = hexToInternal('#3b82f6');
    expect(c.l).toBeGreaterThanOrEqual(0);
    expect(c.l).toBeLessThanOrEqual(1);
    expect(c.c).toBeGreaterThanOrEqual(0);
    expect(c.h).toBeGreaterThanOrEqual(0);
    expect(c.h).toBeLessThanOrEqual(360);
  });
});

describe('internalToSrgb', () => {
  it('returns array of 3 values in [0,1]', () => {
    const srgb = internalToSrgb({ l: 0.5, c: 0.1, h: 250 });
    expect(srgb.length).toBe(3);
    for (const v of srgb) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(1);
    }
  });
});

describe('sRGB ↔ HSL', () => {
  it('roundtrips mid-gray', () => {
    const rgb: [number, number, number] = [0.5, 0.5, 0.5];
    const hsl = srgbToHsl(rgb);
    const result = hslToSrgb(hsl);
    result.forEach((v, i) => expect(v).toBeCloseTo(rgb[i]!, 4));
  });

  it('red has hue ~0', () => {
    const hsl = srgbToHsl([1, 0, 0]);
    expect(hsl.h).toBeCloseTo(0, 0);
    expect(hsl.s).toBeCloseTo(100, 0);
  });
});

describe('sRGB ↔ HSV', () => {
  it('roundtrips a color', () => {
    const rgb: [number, number, number] = [0.2, 0.6, 0.9];
    const hsv = srgbToHsv(rgb);
    const result = hsvToSrgb(hsv);
    result.forEach((v, i) => expect(v).toBeCloseTo(rgb[i]!, 4));
  });

  it('black has s=0, v=0', () => {
    const hsv = srgbToHsv([0, 0, 0]);
    expect(hsv.s).toBe(0);
    expect(hsv.v).toBe(0);
  });
});

describe('sRGB ↔ Lab', () => {
  it('roundtrips a color', () => {
    const rgb: [number, number, number] = [0.3, 0.5, 0.7];
    const lab = srgbToLab(rgb);
    const result = labToSrgb(lab);
    result.forEach((v, i) => expect(v).toBeCloseTo(rgb[i]!, 3));
  });
});

describe('sRGB ↔ LCH', () => {
  it('roundtrips a color', () => {
    const rgb: [number, number, number] = [0.3, 0.5, 0.7];
    const lch = srgbToLch(rgb);
    const result = lchToSrgb(lch);
    result.forEach((v, i) => expect(v).toBeCloseTo(rgb[i]!, 3));
  });
});

describe('gradient builders', () => {
  it('gradientOklch returns a linear-gradient string', () => {
    expect(gradientOklch('l', 0.5, 0.1, 250)).toMatch(/^linear-gradient\(to right,/);
  });

  it('gradientOklch hue channel has 37 stops', () => {
    const g = gradientOklch('h', 0.5, 0.1, 250);
    const stops = g.match(/oklch\(|#d4d3cd/g);
    expect(stops!.length).toBe(37);
  });

  it('gradientOklch lightness channel has 21 stops', () => {
    const g = gradientOklch('l', 0.5, 0.1, 250);
    const stops = g.match(/oklch\(|#d4d3cd/g);
    expect(stops!.length).toBe(21);
  });

  it('gradientRgb returns a linear-gradient string', () => {
    expect(gradientRgb('r', 128, 128, 128)).toMatch(/^linear-gradient\(to right,/);
  });

  it('gradientRgb has 11 stops', () => {
    const g = gradientRgb('r', 128, 128, 128);
    expect(g.match(/rgb\(/g)!.length).toBe(11);
  });

  it('gradientHsl returns a linear-gradient string', () => {
    expect(gradientHsl('h', { h: 180, s: 50, l: 50 })).toMatch(/^linear-gradient\(to right,/);
  });

  it('gradientLch returns a linear-gradient string', () => {
    expect(gradientLch('L', { L: 50, C: 50, H: 250 })).toMatch(/^linear-gradient\(to right,/);
  });

  it('gradientLab returns a linear-gradient string', () => {
    expect(gradientLab('L', { L: 50, a: 0, b: 0 })).toMatch(/^linear-gradient\(to right,/);
  });

  it('gradientHueStrip has 37 stops', () => {
    const g = gradientHueStrip();
    expect(g).toMatch(/^linear-gradient\(to right,/);
    expect(g.match(/hsl\(/g)!.length).toBe(37);
  });
});

describe('formatFooterText', () => {
  const color = { l: 0.6, c: 0.15, h: 250 };
  const srgb: [number, number, number] = [0.2, 0.4, 0.9];

  it('HEX format returns a hex string', () => {
    expect(formatFooterText('HEX', color, srgb)).toMatch(/^#[0-9a-f]{6}$/);
  });

  it('OKLCH format returns oklch(...) string', () => {
    const text = formatFooterText('OKLCH', color, srgb);
    expect(text).toMatch(/^oklch\(/);
    expect(text).toContain('%');
  });

  it('RGB format returns rgb(...) string', () => {
    expect(formatFooterText('RGB', color, srgb)).toMatch(/^rgb\(\d+, \d+, \d+\)$/);
  });

  it('HSL format returns hsl(...) string', () => {
    expect(formatFooterText('HSL', color, srgb)).toMatch(/^hsl\(/);
  });

  it('LCH format returns lch(...) string', () => {
    expect(formatFooterText('LCH', color, srgb)).toMatch(/^lch\(/);
  });

  it('LAB format returns lab(...) string', () => {
    expect(formatFooterText('LAB', color, srgb)).toMatch(/^lab\(/);
  });

  it('unknown format falls back to hex', () => {
    expect(formatFooterText('UNKNOWN' as ColorFormat, color, srgb)).toMatch(/^#[0-9a-f]{6}$/);
  });
});

describe('computePopoverPosition', () => {
  it('positions popover to the right of anchor by default', () => {
    const pos = computePopoverPosition(
      { right: 100, left: 60, top: 200 } as unknown as DOMRect,
      1200,
      800,
    );
    expect(pos.left).toBe(108);
    expect(pos.top).toBe(200);
  });

  it('flips to the left when not enough room on the right', () => {
    const pos = computePopoverPosition(
      { right: 1000, left: 960, top: 200 } as unknown as DOMRect,
      1200,
      800,
    );
    expect(pos.left).toBe(960 - 288);
  });

  it('clamps top to at least 8px from viewport top', () => {
    const pos = computePopoverPosition(
      { right: 100, left: 60, top: 2 } as unknown as DOMRect,
      1200,
      800,
    );
    expect(pos.top).toBe(8);
  });

  it('clamps top so popover fits above viewport bottom', () => {
    const pos = computePopoverPosition(
      { right: 100, left: 60, top: 750 } as unknown as DOMRect,
      1200,
      800,
    );
    expect(pos.top).toBe(800 - 420);
  });
});

describe('hsbToHex', () => {
  it('converts pure red (0, 100, 100)', () => {
    expect(hsbToHex(0, 100, 100)).toBe('#ff0000');
  });

  it('converts pure green (120, 100, 100)', () => {
    expect(hsbToHex(120, 100, 100)).toBe('#00ff00');
  });

  it('converts pure blue (240, 100, 100)', () => {
    expect(hsbToHex(240, 100, 100)).toBe('#0000ff');
  });

  it('converts white (0, 0, 100)', () => {
    expect(hsbToHex(0, 0, 100)).toBe('#ffffff');
  });

  it('converts black (0, 0, 0)', () => {
    expect(hsbToHex(0, 0, 0)).toBe('#000000');
  });

  it('converts a mid-tone color (210, 65, 55)', () => {
    // HSB(210, 65, 55) → blue palette entry from spec
    const hex = hsbToHex(210, 65, 55);
    expect(hex).toMatch(/^#[0-9a-f]{6}$/);
    // Should be a dark blue — verify components are in right ballpark
    const r = parseInt(hex.slice(1, 3), 16);
    const _g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    expect(r).toBeLessThan(80);
    expect(b).toBeGreaterThan(100);
  });
});
