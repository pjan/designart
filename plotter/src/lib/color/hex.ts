import { clamp01, clamp255 } from '$lib/math';
import type { HexColor, Hsl01, Rgb01, Rgb255, Rgba01 } from './types.ts';

const HEX_3 = /^#?([a-f\d])([a-f\d])([a-f\d])$/i;
const HEX_6 = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i;

export function normalizeHex(input: string): HexColor | null {
  const trimmed = input.trim();
  const short = HEX_3.exec(trimmed);
  if (short) {
    const [, r = '0', g = '0', b = '0'] = short;
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase() as HexColor;
  }
  const long = HEX_6.exec(trimmed);
  if (long) return `#${long[1]}${long[2]}${long[3]}`.toLowerCase() as HexColor;
  return null;
}

export function hexToRgb255(hex: string): Rgb255 | null {
  const normalized = normalizeHex(hex);
  if (!normalized) return null;
  return [
    parseInt(normalized.slice(1, 3), 16),
    parseInt(normalized.slice(3, 5), 16),
    parseInt(normalized.slice(5, 7), 16),
  ];
}

export function hexToRgb01(hex: string): Rgb01 | null {
  const rgb = hexToRgb255(hex);
  if (!rgb) return null;
  return rgb255ToRgb01(rgb);
}

export function hexToRgba01(hex: string, alpha = 1): Rgba01 | null {
  const rgb = hexToRgb01(hex);
  if (!rgb) return null;
  return [rgb[0], rgb[1], rgb[2], clamp01(alpha)];
}

export function rgb255ToHex([red, green, blue]: Rgb255): HexColor {
  return `#${[red, green, blue]
    .map((value) => clamp255(value).toString(16).padStart(2, '0'))
    .join('')}` as HexColor;
}

export function rgb01ToHex(rgb: Rgb01): HexColor {
  return rgb255ToHex(rgb01ToRgb255(rgb));
}

export function rgb255ToRgb01([red, green, blue]: Rgb255): Rgb01 {
  return [clamp255(red) / 255, clamp255(green) / 255, clamp255(blue) / 255];
}

export function rgb01ToRgb255([red, green, blue]: Rgb01): Rgb255 {
  return [clamp255(clamp01(red) * 255), clamp255(clamp01(green) * 255), clamp255(clamp01(blue) * 255)];
}

export function rgb01ToHsl01([red, green, blue]: Rgb01): Hsl01 {
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const lightness = (max + min) / 2;
  if (max === min) return [0, 0, lightness];

  const delta = max - min;
  const saturation = lightness > 0.5 ? delta / (2 - max - min) : delta / (max + min);
  let hue =
    max === red
      ? (green - blue) / delta + (green < blue ? 6 : 0)
      : max === green
        ? (blue - red) / delta + 2
        : (red - green) / delta + 4;
  hue /= 6;
  return [hue, saturation, lightness];
}

export function hsl01ToRgb01([h, s, l]: Hsl01): Rgb01 {
  const hue = ((h % 1) + 1) % 1;
  if (s === 0) return [l, l, l];

  const hue2rgb = (p: number, q: number, t: number): number => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };

  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [hue2rgb(p, q, hue + 1 / 3), hue2rgb(p, q, hue), hue2rgb(p, q, hue - 1 / 3)];
}

export function hexToHsl01(hex: string): Hsl01 {
  const rgb = hexToRgb01(hex) ?? [0, 0, 0];
  return rgb01ToHsl01(rgb);
}

export function hsl01ToHex(hsl: Hsl01): HexColor {
  return rgb01ToHex(hsl01ToRgb01(hsl));
}

export function grayscaleHex(hex: string): HexColor {
  const [red, green, blue] = hexToRgb255(hex) ?? [0, 0, 0];
  const gray = Math.round(red * 0.299 + green * 0.587 + blue * 0.114);
  return rgb255ToHex([gray, gray, gray]);
}

export function hsv360ToHex(h: number, s: number, v: number): HexColor {
  const hue = (((h / 360) % 1) + 1) % 1;
  const sat = clamp01(s / 100);
  const val = clamp01(v / 100);

  const i = Math.floor(hue * 6);
  const f = hue * 6 - i;
  const p = val * (1 - sat);
  const q = val * (1 - f * sat);
  const t = val * (1 - (1 - f) * sat);

  switch (i % 6) {
    case 0:
      return rgb01ToHex([val, t, p]);
    case 1:
      return rgb01ToHex([q, val, p]);
    case 2:
      return rgb01ToHex([p, val, t]);
    case 3:
      return rgb01ToHex([p, q, val]);
    case 4:
      return rgb01ToHex([t, p, val]);
    default:
      return rgb01ToHex([val, p, q]);
  }
}
