import { describe, expect, it } from 'vitest';
import { sampleBilinear, sampleEdgeFill, sampleNearest } from '../../src/lib/rasterfx';
import { rgbaBuffer } from './helpers';

describe('rasterfx sampling', () => {
  const buffer = rgbaBuffer(2, 2, [
    [0, 0, 0, 1],
    [1, 0, 0, 1],
    [0, 1, 0, 1],
    [0, 0, 1, 1],
  ]);

  it('samples nearest with explicit edge modes', () => {
    expect(sampleNearest(buffer, 1, 0)[0]).toBe(1);
    expect(sampleNearest(buffer, -1, 0)).toEqual([0, 0, 0, 0]);
    expect(sampleNearest(buffer, -1, 0, { edge: 'clamp' })).toEqual([0, 0, 0, 1]);
    expect(sampleNearest(buffer, 2, 0, { edge: 'wrap' })).toEqual([0, 0, 0, 1]);
    expect(sampleEdgeFill(buffer, 10, 0)).toEqual([1, 0, 0, 1]);
  });

  it('samples bilinear by interpolating four corners', () => {
    const rgba = sampleBilinear(buffer, 0.5, 0.5, { edge: 'clamp' });
    expect(rgba[0]).toBeCloseTo(0.25, 6);
    expect(rgba[1]).toBeCloseTo(0.25, 6);
    expect(rgba[2]).toBeCloseTo(0.25, 6);
    expect(rgba[3]).toBeCloseTo(1, 6);
  });
});
