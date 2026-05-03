import type { Rgba01 } from '../../src/lib/color';
import { createRgbaBuffer, pixelIndex, type RgbaBuffer } from '../../src/lib/rasterfx';

export function rgbaBuffer(width: number, height: number, pixels: readonly Rgba01[]): RgbaBuffer {
  const buffer = createRgbaBuffer(width, height, [0, 0, 0, 0]);
  pixels.forEach((pixel, index) => {
    const i = index * 4;
    buffer.data[i] = Math.round(pixel[0] * 255);
    buffer.data[i + 1] = Math.round(pixel[1] * 255);
    buffer.data[i + 2] = Math.round(pixel[2] * 255);
    buffer.data[i + 3] = Math.round(pixel[3] * 255);
  });
  return buffer;
}

export function gradientXBuffer(width: number, height: number): RgbaBuffer {
  const buffer = createRgbaBuffer(width, height, [0, 0, 0, 1]);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const value = width === 1 ? 0 : Math.round((x / (width - 1)) * 255);
      const i = pixelIndex(buffer, x, y);
      buffer.data[i] = value;
      buffer.data[i + 1] = value;
      buffer.data[i + 2] = value;
      buffer.data[i + 3] = 255;
    }
  }
  return buffer;
}

export function byteAt(buffer: RgbaBuffer, x: number, y: number, channel = 0): number {
  return buffer.data[pixelIndex(buffer, x, y) + channel] ?? 0;
}
