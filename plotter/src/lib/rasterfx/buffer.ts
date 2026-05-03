import {
  hexToRgba01,
  hsl01ToRgb01,
  type Hsl01,
  type Rgb01,
  type Rgba01,
} from '$lib/color';
import type { RasterPassStats, RgbaBuffer } from './types.ts';

export type RasterColor = string | Rgb01 | Rgba01 | Hsl01;

export function assertRgbaBuffer(buffer: RgbaBuffer): void {
  if (
    !Number.isInteger(buffer.width) ||
    !Number.isInteger(buffer.height) ||
    buffer.width <= 0 ||
    buffer.height <= 0
  ) {
    throw new Error('RgbaBuffer dimensions must be positive integers');
  }
  if (buffer.data.length !== buffer.width * buffer.height * 4) {
    throw new Error('RgbaBuffer data length does not match dimensions');
  }
}

export function createRgbaBuffer(
  width: number,
  height: number,
  fill: Rgba01 = [0, 0, 0, 0],
): RgbaBuffer {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0) {
    throw new Error('createRgbaBuffer dimensions must be positive integers');
  }
  const data = new Uint8ClampedArray(width * height * 4);
  const rgba = [
    clampByte(fill[0] * 255),
    clampByte(fill[1] * 255),
    clampByte(fill[2] * 255),
    clampByte(fill[3] * 255),
  ] as const;
  for (let index = 0; index < data.length; index += 4) {
    data[index] = rgba[0];
    data[index + 1] = rgba[1];
    data[index + 2] = rgba[2];
    data[index + 3] = rgba[3];
  }
  return { width, height, data };
}

export function cloneRgbaBuffer(buffer: RgbaBuffer): RgbaBuffer {
  assertRgbaBuffer(buffer);
  return { width: buffer.width, height: buffer.height, data: new Uint8ClampedArray(buffer.data) };
}

export function mapRgbaBuffer(
  buffer: RgbaBuffer,
  fn: (rgba: Rgba01, x: number, y: number) => Rgba01,
): RgbaBuffer {
  assertRgbaBuffer(buffer);
  const out = new Uint8ClampedArray(buffer.data.length);
  for (let y = 0; y < buffer.height; y++) {
    for (let x = 0; x < buffer.width; x++) {
      const i = pixelIndex(buffer, x, y);
      const mapped = fn(byteRgbaAt(buffer, i), x, y);
      out[i] = clampByte(mapped[0] * 255);
      out[i + 1] = clampByte(mapped[1] * 255);
      out[i + 2] = clampByte(mapped[2] * 255);
      out[i + 3] = clampByte(mapped[3] * 255);
    }
  }
  return { width: buffer.width, height: buffer.height, data: out };
}

export function pixelIndex(buffer: Pick<RgbaBuffer, 'width'>, x: number, y: number): number {
  return 4 * (y * buffer.width + x);
}

export function luminance255(r: number, g: number, b: number): number {
  return r * 0.299 + g * 0.587 + b * 0.114;
}

export function clampByte(value: number): number {
  return Math.max(0, Math.min(255, Math.round(value)));
}

export function clampUnit(value: number): number {
  return Math.max(0, Math.min(1, value));
}

export function colorToRgba01(
  color: RasterColor | undefined,
  fallback: Rgba01 = [0, 0, 0, 1],
): Rgba01 {
  if (!color) return fallback;
  if (typeof color === 'string') return hexToRgba01(color, 1) ?? fallback;
  if (color.length === 4) {
    return [
      clampUnit(color[0] ?? fallback[0]),
      clampUnit(color[1] ?? fallback[1]),
      clampUnit(color[2] ?? fallback[2]),
      clampUnit(color[3] ?? fallback[3]),
    ];
  }
  const [a, b, c] = color;
  if (a !== undefined && b !== undefined && c !== undefined) {
    return [clampUnit(a), clampUnit(b), clampUnit(c), 1];
  }
  return [...hsl01ToRgb01([0, 0, 0]), 1];
}

export function rgbaBufferFromImageData(imageData: ImageData): RgbaBuffer {
  return {
    width: imageData.width,
    height: imageData.height,
    data: new Uint8ClampedArray(imageData.data),
  };
}

export function rgbaBufferToImageData(buffer: RgbaBuffer): ImageData {
  assertRgbaBuffer(buffer);
  return new ImageData(new Uint8ClampedArray(buffer.data), buffer.width, buffer.height);
}

export function rasterStats(buffer: RgbaBuffer, previous?: RgbaBuffer): RasterPassStats {
  assertRgbaBuffer(buffer);
  if (previous) {
    assertRgbaBuffer(previous);
    if (previous.width !== buffer.width || previous.height !== buffer.height) {
      throw new Error('rasterStats previous buffer dimensions must match');
    }
  }
  let nonEmptyPixels = 0;
  let changedPixels = 0;
  let luminanceTotal = 0;
  let minAlpha = 255;
  let maxAlpha = 0;
  for (let i = 0; i < buffer.data.length; i += 4) {
    const r = buffer.data[i] ?? 0;
    const g = buffer.data[i + 1] ?? 0;
    const b = buffer.data[i + 2] ?? 0;
    const a = buffer.data[i + 3] ?? 0;
    if (a > 0) nonEmptyPixels++;
    if (
      previous &&
      (r !== (previous.data[i] ?? 0) ||
        g !== (previous.data[i + 1] ?? 0) ||
        b !== (previous.data[i + 2] ?? 0) ||
        a !== (previous.data[i + 3] ?? 0))
    ) {
      changedPixels++;
    }
    luminanceTotal += luminance255(r, g, b) / 255;
    minAlpha = Math.min(minAlpha, a);
    maxAlpha = Math.max(maxAlpha, a);
  }
  return {
    width: buffer.width,
    height: buffer.height,
    nonEmptyPixels,
    changedPixels,
    meanLuminance: luminanceTotal / (buffer.width * buffer.height),
    minAlpha,
    maxAlpha,
  };
}

export function byteRgbaAt(buffer: RgbaBuffer, index: number): Rgba01 {
  return [
    (buffer.data[index] ?? 0) / 255,
    (buffer.data[index + 1] ?? 0) / 255,
    (buffer.data[index + 2] ?? 0) / 255,
    (buffer.data[index + 3] ?? 0) / 255,
  ];
}

export function writeRgba01(data: Uint8ClampedArray, index: number, rgba: Rgba01): void {
  data[index] = clampByte(rgba[0] * 255);
  data[index + 1] = clampByte(rgba[1] * 255);
  data[index + 2] = clampByte(rgba[2] * 255);
  data[index + 3] = clampByte(rgba[3] * 255);
}
