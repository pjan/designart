import { describe, expect, it } from 'vitest';
import {
  assertRgbaBuffer,
  cloneRgbaBuffer,
  createRgbaBuffer,
  mapRgbaBuffer,
  pixelIndex,
  rasterStats,
} from '../../src/lib/rasterfx';

describe('rasterfx buffer', () => {
  it('creates, validates, clones, and maps rgba buffers', () => {
    const buffer = createRgbaBuffer(2, 2, [0.2, 0.4, 0.6, 1]);
    expect(buffer.data.slice(0, 4)).toEqual(new Uint8ClampedArray([51, 102, 153, 255]));
    expect(() => assertRgbaBuffer(buffer)).not.toThrow();
    expect(() => createRgbaBuffer(0, 1)).toThrow();
    expect(() => assertRgbaBuffer({ width: 2, height: 2, data: new Uint8ClampedArray(4) })).toThrow();

    const clone = cloneRgbaBuffer(buffer);
    clone.data[0] = 255;
    expect(buffer.data[0]).toBe(51);

    const mapped = mapRgbaBuffer(buffer, ([r, g, b, a]) => [1 - r, 1 - g, 1 - b, a]);
    expect(mapped.data[0]).toBe(204);
  });

  it('computes indexes and stats', () => {
    const buffer = createRgbaBuffer(3, 2, [0, 0, 0, 0]);
    buffer.data[pixelIndex(buffer, 2, 1) + 3] = 255;
    const stats = rasterStats(buffer);
    expect(pixelIndex(buffer, 2, 1)).toBe(20);
    expect(stats.nonEmptyPixels).toBe(1);
    expect(stats.maxAlpha).toBe(255);
  });
});
