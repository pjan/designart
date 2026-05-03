import { assertRgbaBuffer, clampByte, cloneRgbaBuffer, pixelIndex } from './buffer.ts';
import type { PixelateOptions, PosterizeOptions, RgbaBuffer } from './types.ts';

export function applyPixelate(buffer: RgbaBuffer, options: PixelateOptions): RgbaBuffer {
  assertRgbaBuffer(buffer);
  const blockSize = Math.max(1, Math.floor(options.blockSize));
  const out = cloneRgbaBuffer(buffer);
  for (let by = 0; by < buffer.height; by += blockSize) {
    for (let bx = 0; bx < buffer.width; bx += blockSize) {
      const color = options.mode === 'average'
        ? blockAverage(buffer, bx, by, blockSize)
        : blockCenter(buffer, bx, by, blockSize);
      fillBlock(out, bx, by, blockSize, color);
    }
  }
  return out;
}

export function applyPosterize(buffer: RgbaBuffer, options: PosterizeOptions): RgbaBuffer {
  assertRgbaBuffer(buffer);
  if (!Number.isInteger(options.levels) || options.levels < 2) {
    throw new Error('posterize levels must be an integer >= 2');
  }
  const channels = options.channels ?? ['r', 'g', 'b'];
  const channelIndexes = channels.map((channel) => ({ r: 0, g: 1, b: 2, a: 3 })[channel]);
  const step = 255 / (options.levels - 1);
  const out = cloneRgbaBuffer(buffer);
  for (let i = 0; i < out.data.length; i += 4) {
    for (const channel of channelIndexes) {
      out.data[i + channel] = clampByte(Math.round((out.data[i + channel] ?? 0) / step) * step);
    }
  }
  return out;
}

function blockCenter(buffer: RgbaBuffer, bx: number, by: number, blockSize: number): readonly [number, number, number, number] {
  const x = Math.min(buffer.width - 1, bx + Math.floor(blockSize / 2));
  const y = Math.min(buffer.height - 1, by + Math.floor(blockSize / 2));
  const i = pixelIndex(buffer, x, y);
  return [
    buffer.data[i] ?? 0,
    buffer.data[i + 1] ?? 0,
    buffer.data[i + 2] ?? 0,
    buffer.data[i + 3] ?? 0,
  ];
}

function blockAverage(buffer: RgbaBuffer, bx: number, by: number, blockSize: number): readonly [number, number, number, number] {
  let r = 0;
  let g = 0;
  let b = 0;
  let a = 0;
  let count = 0;
  for (let y = by; y < Math.min(buffer.height, by + blockSize); y++) {
    for (let x = bx; x < Math.min(buffer.width, bx + blockSize); x++) {
      const i = pixelIndex(buffer, x, y);
      r += buffer.data[i] ?? 0;
      g += buffer.data[i + 1] ?? 0;
      b += buffer.data[i + 2] ?? 0;
      a += buffer.data[i + 3] ?? 0;
      count++;
    }
  }
  return [clampByte(r / count), clampByte(g / count), clampByte(b / count), clampByte(a / count)];
}

function fillBlock(
  buffer: RgbaBuffer,
  bx: number,
  by: number,
  blockSize: number,
  color: readonly [number, number, number, number],
): void {
  for (let y = by; y < Math.min(buffer.height, by + blockSize); y++) {
    for (let x = bx; x < Math.min(buffer.width, bx + blockSize); x++) {
      const i = pixelIndex(buffer, x, y);
      buffer.data[i] = color[0];
      buffer.data[i + 1] = color[1];
      buffer.data[i + 2] = color[2];
      buffer.data[i + 3] = color[3];
    }
  }
}
