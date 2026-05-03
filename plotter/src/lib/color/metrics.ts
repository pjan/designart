import { hexToHsl01, hexToRgb01 } from './hex.ts';
import { srgbToLab, srgbToLch } from './convert.ts';
import { oklchToOklab, srgbToOklch } from './oklch.ts';
import type { Hsl01, HslDistanceWeights, LabColor, NearestColorOptions, OklabColor, Rgb01 } from './types.ts';

function channelLuminance(channel: number): number {
  return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
}

function hueDistance(a: number, b: number): number {
  const delta = Math.abs(a - b) % 1;
  return Math.min(delta, 1 - delta);
}

export function relativeLuminance([red, green, blue]: Rgb01): number {
  return 0.2126 * channelLuminance(red) + 0.7152 * channelLuminance(green) + 0.0722 * channelLuminance(blue);
}

export function contrastRatio(a: Rgb01, b: Rgb01): number {
  const left = relativeLuminance(a);
  const right = relativeLuminance(b);
  const lighter = Math.max(left, right);
  const darker = Math.min(left, right);
  return (lighter + 0.05) / (darker + 0.05);
}

export function isReadableOn(foreground: Rgb01, background: Rgb01, minContrast: number): boolean {
  return contrastRatio(foreground, background) >= minContrast;
}

export function distanceRgb(a: Rgb01, b: Rgb01): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

export function distanceHsl(a: Hsl01, b: Hsl01, weights: HslDistanceWeights = {}): number {
  const h = weights.h ?? 1;
  const s = weights.s ?? 0.9;
  const l = weights.l ?? 0.7;
  return Math.hypot(hueDistance(a[0], b[0]) * h, (a[1] - b[1]) * s, (a[2] - b[2]) * l);
}

export function distanceLab(a: LabColor, b: LabColor): number {
  return Math.hypot(a.L - b.L, a.a - b.a, a.b - b.b);
}

export function distanceOklab(a: OklabColor, b: OklabColor): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

function distanceBySpace(a: string, b: string, options: NearestColorOptions): number {
  const space = options.space ?? 'hsl';
  const rgbA = hexToRgb01(a) ?? [0, 0, 0];
  const rgbB = hexToRgb01(b) ?? [0, 0, 0];
  if (space === 'srgb') return distanceRgb(rgbA, rgbB);
  if (space === 'lab') return distanceLab(srgbToLab([...rgbA]), srgbToLab([...rgbB]));
  if (space === 'lch') {
    const left = srgbToLch([...rgbA]);
    const right = srgbToLch([...rgbB]);
    return Math.hypot(left.L - right.L, left.C - right.C, hueDistance(left.H / 360, right.H / 360) * 100);
  }
  if (space === 'oklab') return distanceOklab(oklchToOklab(srgbToOklch([...rgbA])), oklchToOklab(srgbToOklch([...rgbB])));
  if (space === 'oklch') {
    const left = srgbToOklch([...rgbA]);
    const right = srgbToOklch([...rgbB]);
    return Math.hypot(left[0] - right[0], left[1] - right[1], hueDistance(left[2] / 360, right[2] / 360));
  }
  return distanceHsl(hexToHsl01(a), hexToHsl01(b), options.hslWeights);
}

export function nearestColors<TColor extends string>(
  colors: readonly TColor[],
  target: string,
  options: NearestColorOptions = {},
): TColor[] {
  const count = options.count ?? colors.length;
  return colors
    .map((color) => ({ color, distance: distanceBySpace(color, target, options) }))
    .sort((left, right) => left.distance - right.distance)
    .slice(0, count)
    .map((entry) => entry.color);
}

export function lightnessStdDev(colors: readonly string[], space: 'hsl' | 'oklch' | 'lab' = 'hsl'): number {
  if (colors.length === 0) return 0;
  const lightnesses = colors.map((color) => {
    const rgb = hexToRgb01(color) ?? [0, 0, 0];
    if (space === 'oklch') return srgbToOklch([...rgb])[0];
    if (space === 'lab') return srgbToLab([...rgb]).L / 100;
    return hexToHsl01(color)[2];
  });
  const mean = lightnesses.reduce((sum, value) => sum + value, 0) / lightnesses.length;
  const variance = lightnesses.reduce((sum, value) => sum + (value - mean) ** 2, 0) / lightnesses.length;
  return Math.sqrt(variance);
}

export function brightestIndex(colors: readonly string[], space: 'hsl' | 'oklch' | 'lab' = 'hsl'): number {
  if (colors.length === 0) return -1;
  let best = 0;
  let bestLightness = -Infinity;
  for (const [index, color] of colors.entries()) {
    const rgb = hexToRgb01(color) ?? [0, 0, 0];
    const lightness =
      space === 'oklch' ? srgbToOklch([...rgb])[0] : space === 'lab' ? srgbToLab([...rgb]).L / 100 : hexToHsl01(color)[2];
    if (lightness > bestLightness) {
      bestLightness = lightness;
      best = index;
    }
  }
  return best;
}
