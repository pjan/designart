import { clamp01 } from '$lib/math';
import type { RandomStream } from '$lib/random';
import { hexToRgb01, hsl01ToHex, rgb01ToHex, rgb01ToHsl01 } from './hex.ts';
import { hsvToSrgb, srgbToLab, labToSrgb } from './convert.ts';
import { srgbToOklch, oklchToSrgb } from './oklch.ts';
import { maxChroma } from './gamut.ts';
import type { ColorValue, HexColor } from './types.ts';
import type { ColorComparisonSpace } from './color-ext-types.ts';

function colorValueToRgb01(color: ColorValue): readonly [number, number, number] {
  switch (color.space) {
    case 'hex': {
      const rgb = hexToRgb01(color.value);
      return rgb ?? [0, 0, 0];
    }
    case 'srgb': return color.value;
    case 'srgb255': return [color.value[0] / 255, color.value[1] / 255, color.value[2] / 255];
    case 'hsl': {
      const hex = hsl01ToHex(color.value);
      return hex ? (hexToRgb01(hex) ?? [0, 0, 0]) : [0, 0, 0];
    }
    case 'hsv': return hsvToSrgb({ h: color.value[0] * 360, s: color.value[1] * 100, v: color.value[2] * 100 });
    case 'lab': return labToSrgb(color.value);
    case 'lch': {
      const lab = { L: color.value.L, a: color.value.C * Math.cos(color.value.H * Math.PI / 180), b: color.value.C * Math.sin(color.value.H * Math.PI / 180) };
      return labToSrgb(lab);
    }
    case 'oklab': return oklchToSrgb([color.value[0], Math.hypot(color.value[1], color.value[2]), Math.atan2(color.value[2], color.value[1]) * 180 / Math.PI]);
    case 'oklch': return oklchToSrgb([...color.value] as [number, number, number]);
  }
}

function clampSrgb(r: number, g: number, b: number): readonly [number, number, number] {
  return [clamp01(r), clamp01(g), clamp01(b)];
}

export function jitterColor(
  color: ColorValue,
  options: {
    readonly space?: ColorComparisonSpace;
    readonly hue?: number;
    readonly saturation?: number;
    readonly lightness?: number;
    readonly chroma?: number;
    readonly alpha?: number;
    readonly clampGamut?: boolean;
  },
  rng: RandomStream,
): HexColor {
  const rgb = colorValueToRgb01(color);
  const space = options.space ?? 'oklch';
  const gauss = () => {
    const u1 = rng.next();
    const u2 = rng.next();
    return Math.sqrt(-2 * Math.log(Math.max(1e-10, u1))) * Math.cos(2 * Math.PI * u2);
  };

  if (space === 'hsl' || space === 'hsv') {
    const hsl = rgb01ToHsl01([...rgb] as [number, number, number]);
    const h = ((hsl[0] + (options.hue ?? 0) * gauss()) % 1 + 1) % 1;
    const s = clamp01(hsl[1] + (options.saturation ?? 0) * gauss());
    const l = clamp01(hsl[2] + (options.lightness ?? 0) * gauss());
    return hsl01ToHex([h, s, l]);
  }

  if (space === 'lab') {
    const lab = srgbToLab([...rgb] as [number, number, number]);
    const L = Math.max(0, Math.min(100, lab.L + (options.lightness ?? 0) * 100 * gauss()));
    const a = lab.a + (options.chroma ?? options.saturation ?? 0) * 50 * gauss();
    const b = lab.b + (options.chroma ?? options.saturation ?? 0) * 50 * gauss();
    const out = labToSrgb({ L, a, b });
    return rgb01ToHex(clampSrgb(out[0], out[1], out[2]));
  }

  // oklch (default)
  const oklch = srgbToOklch([...rgb] as [number, number, number]);
  const L = clamp01(oklch[0] + (options.lightness ?? 0) * gauss());
  const C = Math.max(0, oklch[1] + (options.chroma ?? options.saturation ?? 0) * gauss());
  const H = ((oklch[2] + (options.hue ?? 0) * 360 * gauss()) % 360 + 360) % 360;
  const clampedC = (options.clampGamut ?? true) ? Math.min(C, maxChroma(L, H)) : C;
  const out = oklchToSrgb([L, clampedC, H]);
  return rgb01ToHex(clampSrgb(out[0], out[1], out[2]));
}

export function shadeHex(
  color: ColorValue,
  percent: number,
  space?: ColorComparisonSpace,
): HexColor {
  const rgb = colorValueToRgb01(color);
  const s = space ?? 'oklch';
  const factor = percent / 100;

  if (s === 'hsl' || s === 'hsv') {
    const hsl = rgb01ToHsl01([...rgb] as [number, number, number]);
    const l = clamp01(hsl[2] + factor);
    return hsl01ToHex([hsl[0], hsl[1], l]);
  }

  if (s === 'lab') {
    const lab = srgbToLab([...rgb] as [number, number, number]);
    const L = Math.max(0, Math.min(100, lab.L + factor * 100));
    const out = labToSrgb({ L, a: lab.a, b: lab.b });
    return rgb01ToHex(clampSrgb(out[0], out[1], out[2]));
  }

  // oklch
  const oklch = srgbToOklch([...rgb] as [number, number, number]);
  const L = clamp01(oklch[0] + factor);
  const C = Math.min(oklch[1], maxChroma(L, oklch[2]));
  const out = oklchToSrgb([L, C, oklch[2]]);
  return rgb01ToHex(clampSrgb(out[0], out[1], out[2]));
}
