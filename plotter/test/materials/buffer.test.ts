import { describe, expect, it } from 'vitest';
import { blendRgbaBuffers, cloneRgbaBuffer, createRgbaBuffer, mapRgbaBuffer } from '../../src/lib/materials';

describe('materials buffer helpers', () => {
  it('creates and clones buffers without aliasing data', () => {
    const buffer = createRgbaBuffer(2, 2, [0.2, 0.3, 0.4, 1]);
    const clone = cloneRgbaBuffer(buffer);
    clone.data[0] = 255;
    expect(buffer.data[0]).not.toBe(clone.data[0]);
  });

  it('maps pixels into a new buffer', () => {
    const buffer = createRgbaBuffer(1, 1, [0.2, 0.3, 0.4, 1]);
    const mapped = mapRgbaBuffer(buffer, ([r, g, b, a]) => [1 - r, 1 - g, 1 - b, a]);
    expect(mapped.data[0]).toBeGreaterThan(buffer.data[0] ?? 0);
    expect(buffer.data[0]).toBe(51);
  });

  it('blends color while preserving source-over alpha semantics', () => {
    const base = createRgbaBuffer(1, 1, [0.5, 0.5, 0.5, 1]);
    const layer = createRgbaBuffer(1, 1, [1, 0, 0, 0.5]);
    const out = blendRgbaBuffers(base, layer, { opacity: 1, blendMode: 'normal' });
    expect(out.data[0]).toBeGreaterThan(out.data[1] ?? 0);
    expect(out.data[3]).toBe(255);
  });
});
