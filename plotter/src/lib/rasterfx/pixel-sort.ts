import { rgb01ToHsl01 } from '$lib/color';
import { assertRgbaBuffer, luminance255, pixelIndex } from './buffer.ts';
import type { ApplyPixelSortOptions, PixelSortKey, RgbaBuffer } from './types.ts';

interface SortPixel {
  readonly rgba: readonly [number, number, number, number];
  readonly key: number;
  readonly order: number;
}

export function applyPixelSort(buffer: RgbaBuffer, options: ApplyPixelSortOptions): RgbaBuffer {
  assertRgbaBuffer(buffer);
  const out = { width: buffer.width, height: buffer.height, data: new Uint8ClampedArray(buffer.data) };
  const lineCount = options.axis === 'x' ? buffer.height : buffer.width;
  for (let line = 0; line < lineCount; line++) sortLine(buffer, out, line, options);
  return out;
}

function sortLine(
  input: RgbaBuffer,
  output: RgbaBuffer,
  line: number,
  options: ApplyPixelSortOptions,
): void {
  const length = options.axis === 'x' ? input.width : input.height;
  const minRunLength = Math.max(2, Math.floor(options.minRunLength ?? 2));
  const maxRunLength = Math.max(minRunLength, Math.floor(options.maxRunLength ?? length));
  let start = -1;
  for (let pos = 0; pos <= length; pos++) {
    const eligible = pos < length && isEligible(input, line, pos, options);
    if (eligible && start < 0) start = pos;
    if ((!eligible || pos === length) && start >= 0) {
      const end = pos;
      for (let chunkStart = start; chunkStart < end; chunkStart += maxRunLength) {
        const chunkEnd = Math.min(end, chunkStart + maxRunLength);
        if (chunkEnd - chunkStart >= minRunLength) sortRun(input, output, line, chunkStart, chunkEnd, options);
      }
      start = -1;
    }
  }
}

function sortRun(
  input: RgbaBuffer,
  output: RgbaBuffer,
  line: number,
  start: number,
  end: number,
  options: ApplyPixelSortOptions,
): void {
  const pixels: SortPixel[] = [];
  for (let pos = start; pos < end; pos++) {
    const { x, y } = coords(line, pos, options.axis);
    const i = pixelIndex(input, x, y);
    const rgba = [
      input.data[i] ?? 0,
      input.data[i + 1] ?? 0,
      input.data[i + 2] ?? 0,
      input.data[i + 3] ?? 0,
    ] as const;
    pixels.push({ rgba, key: keyValue(rgba, options.key ?? 'luminance'), order: pos - start });
  }
  const direction = options.direction ?? 'ascending';
  pixels.sort((a, b) => {
    const diff = direction === 'ascending' ? a.key - b.key : b.key - a.key;
    return diff || a.order - b.order;
  });
  for (let offset = 0; offset < pixels.length; offset++) {
    const { x, y } = coords(line, start + offset, options.axis);
    const i = pixelIndex(output, x, y);
    const rgba = pixels[offset]?.rgba ?? [0, 0, 0, 0];
    output.data[i] = rgba[0];
    output.data[i + 1] = rgba[1];
    output.data[i + 2] = rgba[2];
    output.data[i + 3] = rgba[3];
  }
}

function isEligible(input: RgbaBuffer, line: number, pos: number, options: ApplyPixelSortOptions): boolean {
  const { x, y } = coords(line, pos, options.axis);
  if (options.mask && options.mask.sample(x, y) <= 0) return false;
  const i = pixelIndex(input, x, y);
  const rgba = [
    input.data[i] ?? 0,
    input.data[i + 1] ?? 0,
    input.data[i + 2] ?? 0,
    input.data[i + 3] ?? 0,
  ] as const;
  const value = keyValue(rgba, options.key ?? 'luminance');
  const threshold = options.threshold ?? [0, 1];
  return value >= threshold[0] && value <= threshold[1];
}

function coords(line: number, pos: number, axis: ApplyPixelSortOptions['axis']): { x: number; y: number } {
  return axis === 'x' ? { x: pos, y: line } : { x: line, y: pos };
}

function keyValue(rgba: readonly [number, number, number, number], key: PixelSortKey): number {
  switch (key) {
    case 'red':
      return rgba[0] / 255;
    case 'green':
      return rgba[1] / 255;
    case 'blue':
      return rgba[2] / 255;
    case 'alpha':
      return rgba[3] / 255;
    case 'hue':
      return rgb01ToHsl01([rgba[0] / 255, rgba[1] / 255, rgba[2] / 255])[0];
    case 'saturation':
      return rgb01ToHsl01([rgba[0] / 255, rgba[1] / 255, rgba[2] / 255])[1];
    case 'luminance':
      return luminance255(rgba[0], rgba[1], rgba[2]) / 255;
  }
}
