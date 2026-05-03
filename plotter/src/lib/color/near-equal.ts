import { hexToHsl01, hexToRgb01 } from './hex.ts';
import { srgbToLab } from './convert.ts';
import { srgbToOklch, oklchToOklab } from './oklch.ts';
import { distanceHsl, distanceLab, distanceOklab } from './metrics.ts';
import type { ColorValue } from './types.ts';
import type { ColorComparisonSpace, ColorNearEqualOptions } from './color-ext-types.ts';

function resolveHex(color: ColorValue): string {
  if (color.space === 'hex') return color.value;
  // For non-hex color values, convert through rgb01
  if (color.space === 'srgb') {
    const [r, g, b] = color.value;
    const to255 = (c: number) => Math.round(Math.max(0, Math.min(1, c)) * 255);
    return `#${to255(r).toString(16).padStart(2, '0')}${to255(g).toString(16).padStart(2, '0')}${to255(b).toString(16).padStart(2, '0')}`;
  }
  return '#000000';
}

function distanceInSpace(hexA: string, hexB: string, space: ColorComparisonSpace): number {
  const rgbA = hexToRgb01(hexA) ?? [0, 0, 0];
  const rgbB = hexToRgb01(hexB) ?? [0, 0, 0];

  if (space === 'hsl' || space === 'hsv') {
    return distanceHsl(hexToHsl01(hexA), hexToHsl01(hexB));
  }
  if (space === 'lab') {
    return distanceLab(
      srgbToLab([...rgbA] as [number, number, number]),
      srgbToLab([...rgbB] as [number, number, number]),
    );
  }
  // oklch — use oklab distance for perceptual uniformity
  return distanceOklab(
    oklchToOklab(srgbToOklch([...rgbA] as [number, number, number])),
    oklchToOklab(srgbToOklch([...rgbB] as [number, number, number])),
  );
}

export function colorsNearEqual(
  a: ColorValue,
  b: ColorValue,
  options?: ColorNearEqualOptions,
): boolean {
  const space = options?.space ?? 'oklch';
  const tolerance = options?.tolerance ?? 0.05;
  const hexA = resolveHex(a);
  const hexB = resolveHex(b);
  return distanceInSpace(hexA, hexB, space) <= tolerance;
}
