import { createRandomStream } from '../../src/lib/random';
import { createRgbaBuffer, type MaterialRuntime, type RgbaBuffer } from '../../src/lib/materials';
import { expect } from 'vitest';

export function runtime(seed = 1): MaterialRuntime {
  return { rng: createRandomStream(seed, 'materials.test') };
}

export function sampleBuffer(width = 8, height = 8): RgbaBuffer {
  const buffer = createRgbaBuffer(width, height, [0.5, 0.5, 0.5, 1]);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = 4 * (y * width + x);
      const value = Math.round((x / Math.max(1, width - 1)) * 255);
      buffer.data[i] = value;
      buffer.data[i + 1] = Math.round((y / Math.max(1, height - 1)) * 255);
      buffer.data[i + 2] = 128;
      buffer.data[i + 3] = 255;
    }
  }
  return buffer;
}

export function averageDelta(a: RgbaBuffer, b: RgbaBuffer): number {
  let total = 0;
  for (let i = 0; i < a.data.length; i++) total += Math.abs((a.data[i] ?? 0) - (b.data[i] ?? 0));
  return total / a.data.length;
}

export function expectSameDimensions(a: RgbaBuffer, b: RgbaBuffer): void {
  expect(a.width).toBe(b.width);
  expect(a.height).toBe(b.height);
  expect(a.data.length).toBe(b.data.length);
}
