import type { HexColor, Hsl01, Hsl360, OklchColor, Rgb01, Rgb255 } from './types.ts';

let parseCtx: CanvasRenderingContext2D | null = null;

function getParseCtx(): CanvasRenderingContext2D {
  if (!parseCtx) {
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) throw new Error('2D canvas context unavailable');
    parseCtx = context;
  }
  return parseCtx;
}

export function parseCssColorToHex(input: string): HexColor | null {
  if (!input || typeof input !== 'string') return null;

  const str = input.trim();
  if (!str) return null;

  if (/^[0-9a-fA-F]{3}$/.test(str)) {
    const r = str[0],
      g = str[1],
      b = str[2];
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase() as HexColor;
  }
  if (/^[0-9a-fA-F]{6}$/.test(str)) return `#${str}`.toLowerCase() as HexColor;
  if (/^#[0-9a-fA-F]{3}$/.test(str)) {
    const r = str[1],
      g = str[2],
      b = str[3];
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase() as HexColor;
  }
  if (/^#[0-9a-fA-F]{6}$/.test(str)) return str.toLowerCase() as HexColor;

  const ctx = getParseCtx();
  ctx.clearRect(0, 0, 1, 1);
  ctx.fillStyle = 'rgba(0,0,0,0)';
  ctx.fillStyle = str;
  const parsed = ctx.fillStyle;

  if (parsed === 'rgba(0, 0, 0, 0)' && str !== 'transparent' && str !== 'rgba(0,0,0,0)') {
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = str;
    ctx.fillRect(0, 0, 1, 1);
    const pixel = ctx.getImageData(0, 0, 1, 1).data;
    if (pixel[3] === 0) {
      ctx.fillStyle = '#ff0000';
      ctx.fillStyle = str;
      if (ctx.fillStyle === '#ff0000') return null;
    }
  }

  ctx.clearRect(0, 0, 1, 1);
  ctx.fillStyle = str;
  ctx.fillRect(0, 0, 1, 1);
  const { data } = ctx.getImageData(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0] = data;

  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}` as HexColor;
}

export const parseColorToHex = parseCssColorToHex;

export function formatCssRgb(rgb: Rgb01 | Rgb255): string {
  const usesBytes = rgb.some((value) => value > 1);
  const [r, g, b] = usesBytes ? rgb : rgb.map((value) => Math.round(value * 255));
  return `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`;
}

export function formatCssHsl(hsl: Hsl01 | Hsl360): string {
  if (!('h' in hsl)) return `hsl(${(hsl[0] * 360).toFixed(1)}, ${(hsl[1] * 100).toFixed(1)}%, ${(hsl[2] * 100).toFixed(1)}%)`;
  return `hsl(${hsl.h.toFixed(1)}, ${hsl.s.toFixed(1)}%, ${hsl.l.toFixed(1)}%)`;
}

export function formatCssOklch([l, c, h]: OklchColor): string {
  return `oklch(${(l * 100).toFixed(2)}% ${c.toFixed(4)} ${h.toFixed(2)})`;
}
