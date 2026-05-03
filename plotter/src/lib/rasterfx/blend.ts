import type { Rgba01 } from '$lib/color';
import { assertRgbaBuffer, clampByte, clampUnit, pixelIndex } from './buffer.ts';
import type { RasterBlendMode, RgbaBuffer } from './types.ts';

export function blendChannel(base: number, layer: number, mode: RasterBlendMode): number {
  switch (mode) {
    case 'multiply':
      return base * layer;
    case 'screen':
      return 1 - (1 - base) * (1 - layer);
    case 'overlay':
      return overlay(base, layer);
    case 'burn':
      return layer <= 0 ? 0 : 1 - Math.min(1, (1 - base) / layer);
    case 'dodge':
      return layer >= 1 ? 1 : Math.min(1, base / (1 - layer));
    case 'add':
      return Math.min(1, base + layer);
    case 'subtract':
      return Math.max(0, base - layer);
    case 'difference':
      return Math.abs(base - layer);
    case 'darken':
      return Math.min(base, layer);
    case 'lighten':
      return Math.max(base, layer);
    case 'hardLight':
      return overlay(layer, base);
    case 'softLight':
      return (1 - 2 * layer) * base * base + 2 * layer * base;
    case 'normal':
      return layer;
  }
}

export function blendRgba(
  base: Rgba01,
  layer: Rgba01,
  options: { readonly opacity?: number; readonly blendMode?: RasterBlendMode } = {},
): Rgba01 {
  const opacity = clampUnit(options.opacity ?? 1);
  const mode = options.blendMode ?? 'normal';
  const ba = clampUnit(base[3]);
  const la = clampUnit(layer[3]) * opacity;
  const oa = la + ba * (1 - la);
  if (oa <= 0) return [0, 0, 0, 0];
  return [
    composeChannel(base[0], blendChannel(base[0], layer[0], mode), ba, la, oa),
    composeChannel(base[1], blendChannel(base[1], layer[1], mode), ba, la, oa),
    composeChannel(base[2], blendChannel(base[2], layer[2], mode), ba, la, oa),
    oa,
  ];
}

export function blendRgbaBuffers(
  base: RgbaBuffer,
  layer: RgbaBuffer,
  options: { readonly opacity?: number; readonly blendMode?: RasterBlendMode } = {},
): RgbaBuffer {
  assertRgbaBuffer(base);
  assertRgbaBuffer(layer);
  if (base.width !== layer.width || base.height !== layer.height) {
    throw new Error('blendRgbaBuffers requires equal dimensions');
  }
  const out = new Uint8ClampedArray(base.data.length);
  for (let y = 0; y < base.height; y++) {
    for (let x = 0; x < base.width; x++) {
      const i = pixelIndex(base, x, y);
      const rgba = blendRgba(
        [
          (base.data[i] ?? 0) / 255,
          (base.data[i + 1] ?? 0) / 255,
          (base.data[i + 2] ?? 0) / 255,
          (base.data[i + 3] ?? 0) / 255,
        ],
        [
          (layer.data[i] ?? 0) / 255,
          (layer.data[i + 1] ?? 0) / 255,
          (layer.data[i + 2] ?? 0) / 255,
          (layer.data[i + 3] ?? 0) / 255,
        ],
        options,
      );
      out[i] = clampByte(rgba[0] * 255);
      out[i + 1] = clampByte(rgba[1] * 255);
      out[i + 2] = clampByte(rgba[2] * 255);
      out[i + 3] = clampByte(rgba[3] * 255);
    }
  }
  return { width: base.width, height: base.height, data: out };
}

function overlay(base: number, layer: number): number {
  return base < 0.5 ? 2 * base * layer : 1 - 2 * (1 - base) * (1 - layer);
}

function composeChannel(
  base: number,
  blended: number,
  baseAlpha: number,
  layerAlpha: number,
  outAlpha: number,
): number {
  return clampUnit((blended * layerAlpha + base * baseAlpha * (1 - layerAlpha)) / outAlpha);
}
