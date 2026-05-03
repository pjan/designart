import type { Rgba01 } from '$lib/color';
import { assertRgbaBuffer, byteRgbaAt, luminance255, pixelIndex } from './buffer.ts';
import type { RasterEdgeMode, RasterSampleOptions, RgbaBuffer } from './types.ts';

export function sampleNearest(
  buffer: RgbaBuffer,
  x: number,
  y: number,
  options: Pick<RasterSampleOptions, 'edge'> = {},
): Rgba01 {
  assertRgbaBuffer(buffer);
  const ix = Math.floor(x + 0.5);
  const iy = Math.floor(y + 0.5);
  return samplePixel(buffer, ix, iy, options.edge ?? 'transparent');
}

export function sampleBilinear(
  buffer: RgbaBuffer,
  x: number,
  y: number,
  options: Pick<RasterSampleOptions, 'edge'> = {},
): Rgba01 {
  assertRgbaBuffer(buffer);
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const c00 = samplePixel(buffer, x0, y0, options.edge ?? 'transparent');
  const c10 = samplePixel(buffer, x0 + 1, y0, options.edge ?? 'transparent');
  const c01 = samplePixel(buffer, x0, y0 + 1, options.edge ?? 'transparent');
  const c11 = samplePixel(buffer, x0 + 1, y0 + 1, options.edge ?? 'transparent');
  return [
    bilerp(c00[0], c10[0], c01[0], c11[0], fx, fy),
    bilerp(c00[1], c10[1], c01[1], c11[1], fx, fy),
    bilerp(c00[2], c10[2], c01[2], c11[2], fx, fy),
    bilerp(c00[3], c10[3], c01[3], c11[3], fx, fy),
  ];
}

export function sampleRgba(
  buffer: RgbaBuffer,
  x: number,
  y: number,
  options: RasterSampleOptions = {},
): Rgba01 {
  return options.interpolation === 'nearest'
    ? sampleNearest(buffer, x, y, options)
    : sampleBilinear(buffer, x, y, options);
}

export function sampleEdgeFill(buffer: RgbaBuffer, x: number, y: number): Rgba01 {
  return sampleNearest(buffer, x, y, { edge: 'clamp' });
}

export function luminanceAt(buffer: RgbaBuffer, x: number, y: number): number {
  const cx = Math.max(0, Math.min(buffer.width - 1, x));
  const cy = Math.max(0, Math.min(buffer.height - 1, y));
  if (!Number.isInteger(cx) || !Number.isInteger(cy)) return 0;
  const i = pixelIndex(buffer, cx, cy);
  return luminance255(buffer.data[i] ?? 0, buffer.data[i + 1] ?? 0, buffer.data[i + 2] ?? 0);
}

export function channelAt(
  buffer: RgbaBuffer,
  x: number,
  y: number,
  channel: 0 | 1 | 2 | 3,
): number {
  const cx = Math.max(0, Math.min(buffer.width - 1, x));
  const cy = Math.max(0, Math.min(buffer.height - 1, y));
  if (!Number.isInteger(cx) || !Number.isInteger(cy)) return 0;
  return buffer.data[pixelIndex(buffer, cx, cy) + channel] ?? 0;
}

export function resolveCoord(value: number, max: number, mode: RasterEdgeMode): number | null {
  if (max <= 0) return null;
  if (value >= 0 && value < max) return value;
  switch (mode) {
    case 'transparent':
      return null;
    case 'clamp':
      return Math.max(0, Math.min(max - 1, value));
    case 'wrap':
      return ((value % max) + max) % max;
    case 'mirror': {
      if (max === 1) return 0;
      const period = max * 2 - 2;
      const wrapped = ((value % period) + period) % period;
      return wrapped < max ? wrapped : period - wrapped;
    }
  }
}

function samplePixel(buffer: RgbaBuffer, x: number, y: number, edge: RasterEdgeMode): Rgba01 {
  const sx = resolveCoord(x, buffer.width, edge);
  const sy = resolveCoord(y, buffer.height, edge);
  if (sx == null || sy == null) return [0, 0, 0, 0];
  return byteRgbaAt(buffer, pixelIndex(buffer, sx, sy));
}

function bilerp(a: number, b: number, c: number, d: number, fx: number, fy: number): number {
  const top = a * (1 - fx) + b * fx;
  const bottom = c * (1 - fx) + d * fx;
  return top * (1 - fy) + bottom * fy;
}
