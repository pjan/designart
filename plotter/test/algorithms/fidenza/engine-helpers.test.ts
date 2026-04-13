import { describe, expect, it } from 'vitest';
import { getPalette } from '../../../src/lib/core/palettes.ts';
import {
  captureColorSamples,
  createSegmentRanges,
  resolveColorFromSamples,
  skewedRandomWith,
  type SegmentRange,
} from '../../../src/lib/algorithms/fidenza/engine.ts';

describe('engine helpers', () => {
  it('createSegmentRanges partitions the curve into contiguous ranges', () => {
    const ranges = createSegmentRanges({
      pointCount: 20,
      width: 40,
      stepLength: 5,
      squareChunks: false,
      chunkSkew: 0,
      chunkMinLen: 3,
      chunkMaxLen: 8,
      rnd: () => 0.5,
    });

    expect(ranges.length).toBeGreaterThan(0);
    expect(ranges[0]).toEqual({ startIdx: 0, endIdx: 5 });
    expect(ranges.at(-1)?.endIdx).toBe(19);

    const flattened: SegmentRange[] = ranges;
    for (let i = 1; i < flattened.length; i++) {
      expect(flattened[i]?.startIdx).toBe(flattened[i - 1]!.endIdx);
    }
  });

  it('square chunk mode uses width-derived nominal lengths', () => {
    const ranges = createSegmentRanges({
      pointCount: 12,
      width: 20,
      stepLength: 5,
      squareChunks: true,
      chunkSkew: 0,
      chunkMinLen: 3,
      chunkMaxLen: 8,
      rnd: () => 0.5,
    });

    expect(ranges).toEqual([
      { startIdx: 0, endIdx: 4 },
      { startIdx: 4, endIdx: 8 },
      { startIdx: 8, endIdx: 11 },
    ]);
  });

  it('captureColorSamples and resolveColorFromSamples replay weighted picks deterministically', () => {
    const palette = getPalette('luxe');
    const samples = captureColorSamples(palette, () => 0.25);

    expect(samples).toEqual([0.25]);
    expect(resolveColorFromSamples(palette, samples)).toBe('#FCD265');
  });

  it('captureColorSamples and resolveColorFromSamples replay custom palette picks deterministically', () => {
    const palette = getPalette('partyTime');
    const source = [0.25, 0.75];
    let index = 0;

    const samples = captureColorSamples(palette, () => source[index++] ?? 0);
    const expectedInputs = [...source];
    let expectedIndex = 0;
    const expectedColor =
      palette.pickColorFn?.(() => expectedInputs[expectedIndex++] ?? 0) ?? '';

    expect(samples).toEqual(source);
    expect(resolveColorFromSamples(palette, samples)).toBe(expectedColor);
  });

  it('skewedRandomWith matches neutral skew midpoint behavior', () => {
    expect(skewedRandomWith(() => 0.5, 0)).toBeCloseTo(0.5);
  });
});
