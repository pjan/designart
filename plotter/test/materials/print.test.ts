import { describe, expect, it } from 'vitest';
import {
  applyDither,
  applyHalftone,
  applyRegistrationOffset,
  applyScanlines,
  separateChannels,
} from '../../src/lib/materials';
import { averageDelta, runtime, sampleBuffer } from './helpers';

describe('materials print transforms', () => {
  it('applies scanlines and channel registration offsets', () => {
    const input = sampleBuffer();
    expect(averageDelta(input, applyScanlines(input, { spacing: 2, darken: 20, wobble: 0 }, runtime(1))))
      .toBeGreaterThan(0);
    expect(applyRegistrationOffset(input, { red: { x: 1, y: 0 }, blue: { x: -1, y: 0 } }).data)
      .toHaveLength(input.data.length);
  });

  it('applies halftone and dither variants deterministically', () => {
    const input = sampleBuffer();
    expect(applyHalftone(input, { cellSize: 2, blend: 0.5 }).data).toHaveLength(input.data.length);
    expect(applyDither(input, { kind: 'blueNoise' }).data)
      .toEqual(applyDither(input, { kind: 'blueNoise' }).data);
    expect(applyDither(input, { kind: 'floydSteinberg' }).data)
      .toEqual(applyDither(input, { kind: 'floydSteinberg' }).data);
  });

  it('separates requested print channels', () => {
    const channels = separateChannels(sampleBuffer(), ['r', 'c', 'k']);
    expect(channels.r?.data.length).toBe(8 * 8 * 4);
    expect(channels.c?.data.length).toBe(8 * 8 * 4);
    expect(channels.k?.data.length).toBe(8 * 8 * 4);
  });
});
