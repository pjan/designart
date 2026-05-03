import { clamp01, lerp } from '$lib/math';
import { hsl01ToRgb01, hexToRgb01, rgb01ToHex, rgb01ToHsl01 } from './hex.ts';
import {
  labToSrgb,
  lchToSrgb,
  srgbToLab,
  srgbToLch,
} from './convert.ts';
import { oklabToOklch, oklchToOklab, oklchToSrgb, srgbToOklch } from './oklch.ts';
import type {
  HexColor,
  Hsl01,
  HueInterpolation,
  InterpolationOptions,
  LabColor,
  LchColor,
  OklchColor,
  Rgb01,
} from './types.ts';

function hueDelta(a: number, b: number, mode: HueInterpolation = 'shorter'): number {
  const raw = b - a;
  if (mode === 'raw') return raw;
  if (mode === 'increasing') return raw < 0 ? raw + 1 : raw;
  if (mode === 'decreasing') return raw > 0 ? raw - 1 : raw;
  if (mode === 'longer') {
    const shorter = ((raw + 0.5) % 1 + 1) % 1 - 0.5;
    return shorter > 0 ? shorter - 1 : shorter + 1;
  }
  return ((raw + 0.5) % 1 + 1) % 1 - 0.5;
}

function lerpHue01(a: number, b: number, t: number, mode?: HueInterpolation): number {
  return ((a + hueDelta(a, b, mode) * t) % 1 + 1) % 1;
}

function hueDegTo01(deg: number): number {
  return ((deg / 360) % 1 + 1) % 1;
}

function hue01ToDeg(hue: number): number {
  return ((hue % 1) + 1) % 1 * 360;
}

export function lerpRgb(a: Rgb01, b: Rgb01, t: number): Rgb01 {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

export function lerpHsl(a: Hsl01, b: Hsl01, t: number, hue?: HueInterpolation): Hsl01 {
  return [lerpHue01(a[0], b[0], t, hue), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

export function lerpLab(a: LabColor, b: LabColor, t: number): LabColor {
  return { L: lerp(a.L, b.L, t), a: lerp(a.a, b.a, t), b: lerp(a.b, b.b, t) };
}

export function lerpLch(a: LchColor, b: LchColor, t: number, hue?: HueInterpolation): LchColor {
  const h = lerpHue01(hueDegTo01(a.H), hueDegTo01(b.H), t, hue);
  return { L: lerp(a.L, b.L, t), C: lerp(a.C, b.C, t), H: hue01ToDeg(h) };
}

export function lerpOklch(a: OklchColor, b: OklchColor, t: number, hue?: HueInterpolation): OklchColor {
  const h = lerpHue01(hueDegTo01(a[2]), hueDegTo01(b[2]), t, hue);
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), hue01ToDeg(h)];
}

export function interpolateHex(
  a: HexColor,
  b: HexColor,
  t: number,
  options: InterpolationOptions = {},
): HexColor {
  const amount = options.clamp === false ? t : clamp01(t);
  const rgbA = hexToRgb01(a) ?? [0, 0, 0];
  const rgbB = hexToRgb01(b) ?? [0, 0, 0];
  const space = options.space ?? 'srgb';

  if (space === 'hsl') return rgb01ToHex(hsl01ToRgb01(lerpHsl(rgb01ToHsl01(rgbA), rgb01ToHsl01(rgbB), amount, options.hue)));
  if (space === 'lab') return rgb01ToHex(labToSrgb(lerpLab(srgbToLab([...rgbA]), srgbToLab([...rgbB]), amount)));
  if (space === 'lch') return rgb01ToHex(lchToSrgb(lerpLch(srgbToLch([...rgbA]), srgbToLch([...rgbB]), amount, options.hue)));
  if (space === 'oklch') {
    const lch = lerpOklch(srgbToOklch([...rgbA]), srgbToOklch([...rgbB]), amount, options.hue);
    return rgb01ToHex(oklchToSrgb([...lch]));
  }
  if (space === 'oklab') {
    const left = oklchToOklab(srgbToOklch([...rgbA]));
    const right = oklchToOklab(srgbToOklch([...rgbB]));
    return rgb01ToHex(oklchToSrgb(oklabToOklch([lerp(left[0], right[0], amount), lerp(left[1], right[1], amount), lerp(left[2], right[2], amount)])));
  }

  return rgb01ToHex(lerpRgb(rgbA, rgbB, amount));
}
