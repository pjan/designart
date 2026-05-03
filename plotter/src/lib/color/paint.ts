import { hexToRgb01, rgb01ToHex } from './hex.ts';
import { srgbToLab, labToSrgb } from './convert.ts';
import { oklchToOklab, oklabToLinearRgb, srgbToOklch, oklchToSrgb } from './oklch.ts';
import { distanceLab, distanceOklab } from './metrics.ts';
import { clamp01 } from '$lib/math';
import type { ColorValue, HexColor, LabColor, OklabColor } from './types.ts';
import type { PigmentDefinition, PigmentMapOptions, PigmentMixSpace } from './color-ext-types.ts';

function colorValueToRgb01(color: ColorValue): readonly [number, number, number] {
  if (color.space === 'hex') return hexToRgb01(color.value) ?? [0, 0, 0];
  if (color.space === 'srgb') return color.value;
  if (color.space === 'srgb255') return [color.value[0] / 255, color.value[1] / 255, color.value[2] / 255];
  // For other spaces, convert via hex round-trip or direct conversion
  if (color.space === 'oklch') return oklchToSrgb([...color.value] as [number, number, number]);
  if (color.space === 'lab') return labToSrgb(color.value);
  // fallback: hsl/hsv/oklab/lch - convert through available paths
  return [0, 0, 0];
}

function clampSrgb(r: number, g: number, b: number): readonly [number, number, number] {
  return [clamp01(r), clamp01(g), clamp01(b)];
}

export const DEFAULT_PIGMENT_TABLE: readonly PigmentDefinition[] = [
  { id: 'cadmium-yellow', name: 'Cadmium Yellow', hex: '#FDE910' as HexColor, role: 'accent' },
  { id: 'hansa-yellow', name: 'Hansa Yellow', hex: '#E8D44D' as HexColor, role: 'accent' },
  { id: 'cadmium-orange', name: 'Cadmium Orange', hex: '#ED8B00' as HexColor, role: 'accent' },
  { id: 'cadmium-red', name: 'Cadmium Red', hex: '#E30022' as HexColor, role: 'accent' },
  { id: 'quinacridone-magenta', name: 'Quinacridone Magenta', hex: '#8E3A59' as HexColor, role: 'accent' },
  { id: 'cobalt-violet', name: 'Cobalt Violet', hex: '#903E7E' as HexColor, role: 'accent' },
  { id: 'ultramarine-blue', name: 'Ultramarine Blue', hex: '#1B3F8B' as HexColor, role: 'fill' },
  { id: 'cobalt-blue', name: 'Cobalt Blue', hex: '#0047AB' as HexColor, role: 'fill' },
  { id: 'phthalo-blue', name: 'Phthalo Blue', hex: '#000F89' as HexColor, role: 'fill' },
  { id: 'phthalo-green', name: 'Phthalo Green', hex: '#123524' as HexColor, role: 'fill' },
  { id: 'permanent-green', name: 'Permanent Green', hex: '#009966' as HexColor, role: 'fill' },
  { id: 'sap-green', name: 'Sap Green', hex: '#507D2A' as HexColor, role: 'fill' },
  { id: 'burnt-sienna', name: 'Burnt Sienna', hex: '#E97451' as HexColor, role: 'base' },
] as const;

function hexToLab(hex: HexColor): LabColor {
  const rgb = hexToRgb01(hex) ?? [0, 0, 0];
  return srgbToLab([...rgb] as [number, number, number]);
}

function hexToOklab(hex: HexColor): OklabColor {
  const rgb = hexToRgb01(hex) ?? [0, 0, 0];
  const oklch = srgbToOklch([...rgb] as [number, number, number]);
  return oklchToOklab(oklch);
}

/* eslint-disable @typescript-eslint/no-non-null-assertion --
   findNearestPigment is only called after checking table.length > 0. */
function findNearestPigment(lab: LabColor, oklab: OklabColor, table: readonly PigmentDefinition[], space: PigmentMixSpace): PigmentDefinition {
  let best = table[0]!;
  let bestDist = Infinity;
  for (const pigment of table) {
    const d = space === 'oklab'
      ? distanceOklab(oklab, hexToOklab(pigment.hex))
      : distanceLab(lab, hexToLab(pigment.hex));
    if (d < bestDist) {
      bestDist = d;
      best = pigment;
    }
  }
  return best;
}

export function paintPigmentMap(
  color: ColorValue,
  options?: PigmentMapOptions,
): HexColor {
  const table = options?.table ?? DEFAULT_PIGMENT_TABLE;
  const space = options?.mixSpace ?? 'oklab';
  if (table.length === 0) {
    const rgb = colorValueToRgb01(color);
    return rgb01ToHex(rgb);
  }
  const rgb = colorValueToRgb01(color);
  const lab = srgbToLab([...rgb] as [number, number, number]);
  const oklch = srgbToOklch([...rgb] as [number, number, number]);
  const oklab = oklchToOklab(oklch);
  const nearest = findNearestPigment(lab, oklab, table, space);
  return nearest.hex;
}

export function mixWithWhitePigment(
  color: ColorValue,
  amount: number,
  options?: PigmentMapOptions,
): HexColor {
  const rgb = colorValueToRgb01(color);
  const space = options?.mixSpace ?? 'oklab';
  const t = clamp01(amount);

  if (space === 'oklab') {
    const oklch = srgbToOklch([...rgb] as [number, number, number]);
    const oklab = oklchToOklab(oklch);
    const white: [number, number, number] = [1, 0, 0];
    const mixed: [number, number, number] = [
      oklab[0] + (white[0] - oklab[0]) * t,
      oklab[1] + (white[1] - oklab[1]) * t,
      oklab[2] + (white[2] - oklab[2]) * t,
    ];
    const out = oklabToLinearRgb(mixed);
    // linearToSrgb
    const toSrgb = (c: number) => c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
    return rgb01ToHex(clampSrgb(toSrgb(out[0]), toSrgb(out[1]), toSrgb(out[2])));
  }

  const lab = srgbToLab([...rgb] as [number, number, number]);
  const white: LabColor = { L: 100, a: 0, b: 0 };
  const mixed: LabColor = {
    L: lab.L + (white.L - lab.L) * t,
    a: lab.a + (white.a - lab.a) * t,
    b: lab.b + (white.b - lab.b) * t,
  };
  const out = labToSrgb(mixed);
  return rgb01ToHex(clampSrgb(out[0], out[1], out[2]));
}

export function mixWithBlackPigment(
  color: ColorValue,
  amount: number,
  options?: PigmentMapOptions,
): HexColor {
  const rgb = colorValueToRgb01(color);
  const space = options?.mixSpace ?? 'oklab';
  const t = clamp01(amount);

  if (space === 'oklab') {
    const oklch = srgbToOklch([...rgb] as [number, number, number]);
    const oklab = oklchToOklab(oklch);
    const black: [number, number, number] = [0, 0, 0];
    const mixed: [number, number, number] = [
      oklab[0] + (black[0] - oklab[0]) * t,
      oklab[1] + (black[1] - oklab[1]) * t,
      oklab[2] + (black[2] - oklab[2]) * t,
    ];
    const out = oklabToLinearRgb(mixed);
    const toSrgb = (c: number) => c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
    return rgb01ToHex(clampSrgb(toSrgb(out[0]), toSrgb(out[1]), toSrgb(out[2])));
  }

  const lab = srgbToLab([...rgb] as [number, number, number]);
  const black: LabColor = { L: 0, a: 0, b: 0 };
  const mixed: LabColor = {
    L: lab.L + (black.L - lab.L) * t,
    a: lab.a + (black.a - lab.a) * t,
    b: lab.b + (black.b - lab.b) * t,
  };
  const out = labToSrgb(mixed);
  return rgb01ToHex(clampSrgb(out[0], out[1], out[2]));
}
