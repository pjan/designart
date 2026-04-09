import { describe, it, expect } from 'vitest';
import {
  screenLuminance,
  apcaSoftClamp,
  apcaContrast,
  apcaContrastFromY,
  apcaContrastAbs,
  screenLuminanceClamped,
} from '../../src/lib/color/apca.js';

describe('screenLuminance', () => {
  it('white has luminance ~1', () => {
    expect(screenLuminance([1, 1, 1])).toBeCloseTo(1, 4);
  });

  it('black has luminance 0', () => {
    expect(screenLuminance([0, 0, 0])).toBe(0);
  });

  it('respects channel weights (green brightest)', () => {
    const r = screenLuminance([1, 0, 0]);
    const g = screenLuminance([0, 1, 0]);
    const b = screenLuminance([0, 0, 1]);
    expect(g).toBeGreaterThan(r);
    expect(r).toBeGreaterThan(b);
  });

  it('clamps negative channel values to 0', () => {
    expect(screenLuminance([-1, 0, 0])).toBe(0);
  });
});

describe('apcaSoftClamp', () => {
  it('returns 0 for negative input', () => {
    expect(apcaSoftClamp(-0.5)).toBe(0);
  });

  it('passes through values above threshold', () => {
    expect(apcaSoftClamp(0.5)).toBeCloseTo(0.5, 6);
  });

  it('lifts near-black values above the threshold', () => {
    // Input below blkThrs=0.022 should be clamped upward
    const raw = 0.01;
    const clamped = apcaSoftClamp(raw);
    expect(clamped).toBeGreaterThan(raw);
    expect(clamped).toBeGreaterThan(0);
  });

  it('is identity at exact threshold boundary (0.022)', () => {
    // At exactly blkThrs, both branches produce the same result
    const clamped = apcaSoftClamp(0.022);
    expect(clamped).toBeCloseTo(0.022, 5);
  });
});

describe('apcaContrastFromY', () => {
  it('returns 0 when luminances are nearly equal', () => {
    expect(apcaContrastFromY(0.5, 0.5)).toBe(0);
  });

  it('returns positive Lc for dark text on light bg', () => {
    const bg = 0.9; // light
    const txt = 0.1; // dark
    const lc = apcaContrastFromY(txt, bg);
    expect(lc).toBeGreaterThan(0);
  });

  it('returns negative Lc for light text on dark bg', () => {
    const bg = 0.05; // dark
    const txt = 0.8; // light
    const lc = apcaContrastFromY(txt, bg);
    expect(lc).toBeLessThan(0);
  });

  it('magnitude increases with greater difference', () => {
    const lc_low = Math.abs(apcaContrastFromY(0.4, 0.6));
    const lc_high = Math.abs(apcaContrastFromY(0.01, 0.9));
    expect(lc_high).toBeGreaterThan(lc_low);
  });

  it('clips very low contrast to 0', () => {
    // Luminances very close together produce Lc below loClip → should clip to 0
    expect(apcaContrastFromY(0.5, 0.51)).toBe(0);
  });
});

describe('apcaContrast', () => {
  it('black on white gives high positive Lc', () => {
    const lc = apcaContrast([0, 0, 0], [1, 1, 1]);
    expect(lc).toBeGreaterThan(100);
  });

  it('white on black gives high negative Lc', () => {
    const lc = apcaContrast([1, 1, 1], [0, 0, 0]);
    expect(lc).toBeLessThan(-100);
  });

  it('same color gives Lc=0', () => {
    const lc = apcaContrast([0.5, 0.5, 0.5], [0.5, 0.5, 0.5]);
    expect(lc).toBe(0);
  });
});

describe('apcaContrastAbs', () => {
  it('is always non-negative', () => {
    expect(apcaContrastAbs(0.9, 0.05)).toBeGreaterThanOrEqual(0);
    expect(apcaContrastAbs(0.05, 0.9)).toBeGreaterThanOrEqual(0);
  });

  it('matches absolute value of signed contrast', () => {
    const signed = Math.abs(apcaContrastFromY(apcaSoftClamp(0.05), apcaSoftClamp(0.9)));
    const abs = apcaContrastAbs(0.05, 0.9);
    expect(abs).toBeCloseTo(signed, 6);
  });
});

describe('screenLuminanceClamped', () => {
  it('matches apcaSoftClamp(screenLuminance(...))', () => {
    const srgb: [number, number, number] = [0.1, 0.2, 0.3];
    expect(screenLuminanceClamped(srgb)).toBeCloseTo(apcaSoftClamp(screenLuminance(srgb)), 6);
  });

  it('soft-clamps black above 0', () => {
    // Black screen luminance is 0, which is below blkThrs=0.022, so it gets lifted
    const result = screenLuminanceClamped([0, 0, 0]);
    expect(result).toBeGreaterThan(0);
    expect(result).toBeLessThan(0.022);
  });
});
