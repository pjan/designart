import { describe, expect, it } from 'vitest';
import { blendChannel, blendRgbaBuffers, createRgbaBuffer } from '../../src/lib/rasterfx';

describe('rasterfx blending', () => {
  it('evaluates blend modes and source-over alpha', () => {
    expect(blendChannel(0.25, 0.5, 'multiply')).toBeCloseTo(0.125, 6);
    expect(blendChannel(0.25, 0.5, 'screen')).toBeCloseTo(0.625, 6);
    expect(blendChannel(0.25, 0.5, 'difference')).toBeCloseTo(0.25, 6);

    const base = createRgbaBuffer(1, 1, [0.5, 0.5, 0.5, 1]);
    const layer = createRgbaBuffer(1, 1, [1, 0, 0, 0.5]);
    const out = blendRgbaBuffers(base, layer, { blendMode: 'normal' });
    expect(out.data[0]).toBeGreaterThan(out.data[1] ?? 0);
    expect(out.data[3]).toBe(255);
  });
});
