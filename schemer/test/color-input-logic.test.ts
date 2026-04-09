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
} from '../src/lib/color/convert.js';
import type { ColorFormat } from '../src/lib/color/convert.js';

describe('hexToInternal / internalToHex roundtrip', () => {
  it('roundtrips #3b82f6', () => {
    const internal = hexToInternal('#3b82f6');
    expect(internal).toHaveProperty('l');
    expect(internal).toHaveProperty('c');
    expect(internal).toHaveProperty('h');
    const hex = internalToHex(internal);
    expect(hex).toBe('#3b82f6');
  });

  it('roundtrips #000000', () => {
    const internal = hexToInternal('#000000');
    const hex = internalToHex(internal);
    expect(hex).toBe('#000000');
  });

  it('roundtrips #ffffff', () => {
    const internal = hexToInternal('#ffffff');
    const hex = internalToHex(internal);
    expect(hex).toBe('#ffffff');
  });

  it('roundtrips a mid-gray', () => {
    const internal = hexToInternal('#808080');
    const hex = internalToHex(internal);
    expect(hex).toBe('#808080');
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

describe('gradient builders', () => {
  it('gradientOklch returns a linear-gradient string', () => {
    const g = gradientOklch('l', 0.5, 0.1, 250);
    expect(g).toMatch(/^linear-gradient\(to right,/);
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
    const g = gradientRgb('r', 128, 128, 128);
    expect(g).toMatch(/^linear-gradient\(to right,/);
  });

  it('gradientRgb has 11 stops', () => {
    const g = gradientRgb('r', 128, 128, 128);
    const stops = g.match(/rgb\(/g);
    expect(stops!.length).toBe(11);
  });

  it('gradientHsl returns a linear-gradient string', () => {
    const g = gradientHsl('h', { h: 180, s: 50, l: 50 });
    expect(g).toMatch(/^linear-gradient\(to right,/);
  });

  it('gradientLch returns a linear-gradient string', () => {
    const g = gradientLch('L', { L: 50, C: 50, H: 250 });
    expect(g).toMatch(/^linear-gradient\(to right,/);
  });

  it('gradientLab returns a linear-gradient string', () => {
    const g = gradientLab('L', { L: 50, a: 0, b: 0 });
    expect(g).toMatch(/^linear-gradient\(to right,/);
  });

  it('gradientHueStrip returns rainbow gradient with 37 stops', () => {
    const g = gradientHueStrip();
    expect(g).toMatch(/^linear-gradient\(to right,/);
    const stops = g.match(/hsl\(/g);
    expect(stops!.length).toBe(37);
  });
});

describe('formatFooterText', () => {
  const color = { l: 0.6, c: 0.15, h: 250 };
  const srgb: [number, number, number] = [0.2, 0.4, 0.9];

  it('HEX format returns a hex string', () => {
    const text = formatFooterText('HEX', color, srgb);
    expect(text).toMatch(/^#[0-9a-f]{6}$/);
  });

  it('OKLCH format returns oklch(...) string', () => {
    const text = formatFooterText('OKLCH', color, srgb);
    expect(text).toMatch(/^oklch\(/);
    expect(text).toContain('%');
  });

  it('RGB format returns rgb(...) string', () => {
    const text = formatFooterText('RGB', color, srgb);
    expect(text).toMatch(/^rgb\(\d+, \d+, \d+\)$/);
  });

  it('HSL format returns hsl(...) string', () => {
    const text = formatFooterText('HSL', color, srgb);
    expect(text).toMatch(/^hsl\(/);
  });

  it('LCH format returns lch(...) string', () => {
    const text = formatFooterText('LCH', color, srgb);
    expect(text).toMatch(/^lch\(/);
  });

  it('LAB format returns lab(...) string', () => {
    const text = formatFooterText('LAB', color, srgb);
    expect(text).toMatch(/^lab\(/);
  });

  it('unknown format falls back to hex', () => {
    const text = formatFooterText('UNKNOWN' as ColorFormat, color, srgb);
    expect(text).toMatch(/^#[0-9a-f]{6}$/);
  });
});

describe('computePopoverPosition', () => {
  it('positions popover to the right of anchor by default', () => {
    const pos = computePopoverPosition(
      { right: 100, left: 60, top: 200 } as unknown as DOMRect,
      1200,
      800,
    );
    expect(pos.left).toBe(108); // right + 8
    expect(pos.top).toBe(200);
  });

  it('flips to the left when not enough room on the right', () => {
    const pos = computePopoverPosition(
      { right: 1000, left: 960, top: 200 } as unknown as DOMRect,
      1200,
      800,
    );
    // 1000 + 8 + 280 = 1288 > 1200 - 16 = 1184, so flip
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

  it('works with a viewport just wide enough', () => {
    // anchor at right=0, viewport=296 → 0 + 8 + 280 = 288, viewport-16 = 280 → 288 > 280 → flip
    const pos = computePopoverPosition(
      { right: 0, left: -40, top: 100 } as unknown as DOMRect,
      296,
      800,
    );
    expect(pos.left).toBe(-40 - 288);
  });
});
