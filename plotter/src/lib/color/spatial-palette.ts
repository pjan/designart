import { clamp01, lerp } from '$lib/math';
import { hexToRgb01, rgb01ToHex } from './hex.ts';
import type { HexColor } from './types.ts';
import type { PackedGridPalette } from './color-ext-types.ts';

export function packedGridPalette(
  hexString: string,
  columns: number,
  rows: number,
): PackedGridPalette {
  const cleaned = hexString.replace(/[^0-9a-fA-F]/g, '');
  const expected = columns * rows;
  const colors: HexColor[] = [];
  for (let i = 0; i < expected; i++) {
    const start = i * 6;
    const hex = cleaned.slice(start, start + 6);
    colors.push((`#${hex.padEnd(6, '0')}`) as HexColor);
  }
  return { colors, columns, rows };
}

export function samplePaletteGrid(
  palette: PackedGridPalette,
  u: number,
  v: number,
  interpolation: 'nearest' | 'bilinear' = 'nearest',
): HexColor {
  const { colors, columns, rows } = palette;
  if (colors.length === 0) return '#000000' as HexColor;

  const cu = clamp01(u);
  const cv = clamp01(v);

  if (interpolation === 'nearest') {
    const col = Math.min(Math.floor(cu * columns), columns - 1);
    const row = Math.min(Math.floor(cv * rows), rows - 1);
    const index = row * columns + col;
    return colors[index] ?? '#000000' as HexColor;
  }

  // bilinear
  const fx = cu * (columns - 1);
  const fy = cv * (rows - 1);
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const x1 = Math.min(x0 + 1, columns - 1);
  const y1 = Math.min(y0 + 1, rows - 1);
  const tx = fx - x0;
  const ty = fy - y0;

  const c00 = hexToRgb01(colors[y0 * columns + x0] ?? '#000000') ?? [0, 0, 0];
  const c10 = hexToRgb01(colors[y0 * columns + x1] ?? '#000000') ?? [0, 0, 0];
  const c01 = hexToRgb01(colors[y1 * columns + x0] ?? '#000000') ?? [0, 0, 0];
  const c11 = hexToRgb01(colors[y1 * columns + x1] ?? '#000000') ?? [0, 0, 0];

  const r = lerp(lerp(c00[0], c10[0], tx), lerp(c01[0], c11[0], tx), ty);
  const g = lerp(lerp(c00[1], c10[1], tx), lerp(c01[1], c11[1], tx), ty);
  const b = lerp(lerp(c00[2], c10[2], tx), lerp(c01[2], c11[2], tx), ty);

  return rgb01ToHex([r, g, b]);
}
