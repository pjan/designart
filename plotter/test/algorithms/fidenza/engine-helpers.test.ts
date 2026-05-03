import { describe, expect, it } from 'vitest';
import { getFidenzaPalette } from '../../../src/lib/algorithms/fidenza/palettes.ts';
import {
  captureColorSamples,
  curveSafeBounds,
  curveSafeInset,
  createSoftShapeLineSpecs,
  resolveColorFromSamples,
  skewedRandomWith,
} from '../../../src/lib/algorithms/fidenza/engine.ts';
import {
  createChunkedBlockRanges,
  createSegmentRanges,
  createSingleBodySegmentRanges,
  createSquareSegmentRanges,
  type SegmentRange,
} from '../../../src/lib/ribbons/index.ts';

function linePoints(count: number, spacing = 5): Array<{ x: number; y: number }> {
  return Array.from({ length: count }, (_, index) => ({ x: index * spacing, y: 0 }));
}

describe('engine helpers', () => {
  it('createSegmentRanges returns a base segment plus overlays', () => {
    const ranges = createSegmentRanges({
      points: linePoints(40),
      pointCount: 40,
      width: 40,
      stepLength: 5,
      segmentMode: 'standard',
      segmentCountPerSide: 3,
      segmentSpan: 0.18,
      segmentSpanVariance: 0,
      centerBodyBias: 0.7,
      segmentSymmetry: 1,
      chunkMinScale: 1,
      chunkMaxScale: 5,
      chunkSkew: 0,
      rnd: () => 0.5,
    });

    expect(ranges.length).toBeGreaterThan(0);
    expect(ranges[0]).toEqual({ startIdx: 0, endIdx: 39, role: 'base' });
    expect(ranges.slice(1).every((range) => range.role === 'overlay')).toBe(true);
  });

  it('curveSafeInset combines border, margin inset, and curve footprint allowance', () => {
    expect(curveSafeInset(10, 20, 0, 5, 30)).toBe(45);
    expect(curveSafeInset(10, 20, 0, 12, 8)).toBe(42);
  });

  it('curveSafeInset lets edge bleed relax the protected inset', () => {
    expect(curveSafeInset(10, 20, 15, 5, 30)).toBe(30);
    expect(curveSafeInset(10, 20, 80, 5, 30)).toBe(0);
  });

  it('curveSafeBounds shrinks the usable area by the full safe inset', () => {
    expect(
      curveSafeBounds({
        canvasWidth: 200,
        canvasHeight: 100,
        borderWidth: 10,
        marginInset: 20,
        edgeBleed: 0,
        stepLength: 5,
        curveWidth: 30,
      }),
    ).toEqual({
      minX: 45,
      maxX: 155,
      minY: 45,
      maxY: 55,
    });
  });

  it('singleBody mode returns one full-curve segment', () => {
    expect(createSingleBodySegmentRanges(12)).toEqual([
      { startIdx: 0, endIdx: 11, role: 'base' },
    ]);

    const ranges = createSegmentRanges({
      points: linePoints(12),
      pointCount: 12,
      width: 20,
      stepLength: 5,
      segmentMode: 'singleBody',
      segmentCountPerSide: 0,
      segmentSpan: 0.2,
      segmentSpanVariance: 0,
      centerBodyBias: 0.7,
      segmentSymmetry: 1,
      chunkMinScale: 1,
      chunkMaxScale: 5,
      chunkSkew: 0,
      rnd: () => 0.5,
    });

    expect(ranges).toEqual([{ startIdx: 0, endIdx: 11, role: 'base' }]);
  });

  it('high centerBodyBias preserves a larger center body', () => {
    const lowBias = createSegmentRanges({
      points: linePoints(40),
      pointCount: 40,
      width: 20,
      stepLength: 5,
      segmentMode: 'standard',
      segmentCountPerSide: 2,
      segmentSpan: 0.25,
      segmentSpanVariance: 0,
      centerBodyBias: 0.1,
      segmentSymmetry: 1,
      chunkMinScale: 1,
      chunkMaxScale: 5,
      chunkSkew: 0,
      rnd: () => 0.5,
    });
    const highBias = createSegmentRanges({
      points: linePoints(40),
      pointCount: 40,
      width: 20,
      stepLength: 5,
      segmentMode: 'standard',
      segmentCountPerSide: 2,
      segmentSpan: 0.25,
      segmentSpanVariance: 0,
      centerBodyBias: 1,
      segmentSymmetry: 1,
      chunkMinScale: 1,
      chunkMaxScale: 5,
      chunkSkew: 0,
      rnd: () => 0.5,
    });
    const deepestLeft = (ranges: SegmentRange[]) =>
      Math.max(...ranges.filter((range) => range.side === 'left').map((range) => range.endIdx));

    expect(deepestLeft(highBias)).toBeLessThan(deepestLeft(lowBias));
  });

  it('segmentCountPerSide increases overlay count', () => {
    const few = createSegmentRanges({
      points: linePoints(90),
      pointCount: 90,
      width: 20,
      stepLength: 5,
      segmentMode: 'standard',
      segmentCountPerSide: 1,
      segmentSpan: 0.4,
      segmentSpanVariance: 0,
      centerBodyBias: 0.2,
      segmentSymmetry: 1,
      chunkMinScale: 1,
      chunkMaxScale: 5,
      chunkSkew: 0,
      rnd: () => 0.5,
    });
    const many = createSegmentRanges({
      points: linePoints(90),
      pointCount: 90,
      width: 20,
      stepLength: 5,
      segmentMode: 'standard',
      segmentCountPerSide: 4,
      segmentSpan: 0.4,
      segmentSpanVariance: 0,
      centerBodyBias: 0.2,
      segmentSymmetry: 1,
      chunkMinScale: 1,
      chunkMaxScale: 5,
      chunkSkew: 0,
      rnd: () => 0.5,
    });

    expect(many.length).toBeGreaterThan(few.length);
  });

  it('overlay ranges grow monotonically inward on each side', () => {
    const ranges = createSegmentRanges({
      points: linePoints(60),
      pointCount: 60,
      width: 40,
      stepLength: 5,
      segmentMode: 'standard',
      segmentCountPerSide: 4,
      segmentSpan: 0.25,
      segmentSpanVariance: 0.05,
      centerBodyBias: 0.6,
      segmentSymmetry: 0.7,
      chunkMinScale: 1,
      chunkMaxScale: 5,
      chunkSkew: 0,
      rnd: () => 0.5,
    });
    const left = ranges.filter((range) => range.side === 'left').reverse();
    const right = ranges.filter((range) => range.side === 'right').reverse();

    for (let i = 1; i < left.length; i++) {
      expect(left[i]!.endIdx).toBeGreaterThan(left[i - 1]!.endIdx);
    }
    for (let i = 1; i < right.length; i++) {
      expect(right[i]!.startIdx).toBeLessThan(right[i - 1]!.startIdx);
    }
  });

  it('omits degenerate overlays on very short curves', () => {
    const ranges = createSegmentRanges({
      points: linePoints(8),
      pointCount: 8,
      width: 40,
      stepLength: 5,
      segmentMode: 'standard',
      segmentCountPerSide: 4,
      segmentSpan: 0.4,
      segmentSpanVariance: 0.2,
      centerBodyBias: 0.2,
      segmentSymmetry: 1,
      chunkMinScale: 1,
      chunkMaxScale: 5,
      chunkSkew: 0,
      rnd: () => 0.5,
    });

    expect(ranges).toEqual([{ startIdx: 0, endIdx: 7, role: 'base' }]);
  });

  it('superBlocks uses more mirrored overlays than standard by default', () => {
    const standard = createSegmentRanges({
      points: linePoints(50),
      pointCount: 50,
      width: 30,
      stepLength: 5,
      segmentMode: 'standard',
      segmentCountPerSide: 3,
      segmentSpan: 0.2,
      segmentSpanVariance: 0.08,
      centerBodyBias: 0.7,
      segmentSymmetry: 0.1,
      chunkMinScale: 1,
      chunkMaxScale: 5,
      chunkSkew: 0,
      rnd: () => 0.5,
    });
    const superBlocks = createSegmentRanges({
      points: linePoints(50),
      pointCount: 50,
      width: 30,
      stepLength: 5,
      segmentMode: 'superBlocks',
      segmentCountPerSide: 3,
      segmentSpan: 0.2,
      segmentSpanVariance: 0.08,
      centerBodyBias: 0.7,
      segmentSymmetry: 0.1,
      chunkMinScale: 1,
      chunkMaxScale: 5,
      chunkSkew: 0,
      rnd: () => 0.5,
    });

    const standardLeft = standard.filter((range) => range.side === 'left').map((range) => range.endIdx);
    const standardRight = standard.filter((range) => range.side === 'right').map((range) => 49 - range.startIdx);
    const superLeft = superBlocks.filter((range) => range.side === 'left').map((range) => range.endIdx);
    const superRight = superBlocks.filter((range) => range.side === 'right').map((range) => 49 - range.startIdx);

    const standardGap = standardLeft.reduce((sum, value, index) => sum + Math.abs(value - (standardRight[index] ?? value)), 0);
    const superGap = superLeft.reduce((sum, value, index) => sum + Math.abs(value - (superRight[index] ?? value)), 0);

    expect(superGap).toBeLessThanOrEqual(standardGap);
  });

  it('captureColorSamples and resolveColorFromSamples replay weighted picks deterministically', () => {
    const palette = getFidenzaPalette('luxe');
    const samples = captureColorSamples(palette, () => 0.25);

    expect(samples).toEqual([0.25]);
    // Result should be a CSS HSL string (not hex)
    expect(resolveColorFromSamples(palette, samples)).toMatch(/^hsl\(/);
  });

  it('captureColorSamples and resolveColorFromSamples replay generative palette picks deterministically', () => {
    const palette = getFidenzaPalette('partyTime');
    const source = [0.25, 0.75];
    let index = 0;

    const samples = captureColorSamples(palette, () => source[index++] ?? 0);
    expect(samples.length).toBeGreaterThan(0);

    const color1 = resolveColorFromSamples(palette, samples);
    const color2 = resolveColorFromSamples(palette, samples);
    // Same samples should produce the same colour (deterministic replay)
    expect(color1).toBe(color2);
    expect(color1).toMatch(/^hsl\(/);
  });

  it('skewedRandomWith matches neutral skew midpoint behavior', () => {
    expect(skewedRandomWith(() => 0.5, 0)).toBeCloseTo(0.5);
  });

  it('soft shape line specs scale line count with width and density', () => {
    const narrow = createSoftShapeLineSpecs({
      halfWidth: 10,
      curveLength: 300,
      canvasWidth: 1500,
      density: 1,
      spanJitter: 0.04,
      seed: 123,
    });
    const wide = createSoftShapeLineSpecs({
      halfWidth: 40,
      curveLength: 300,
      canvasWidth: 1500,
      density: 1,
      spanJitter: 0.04,
      seed: 123,
    });
    const denser = createSoftShapeLineSpecs({
      halfWidth: 40,
      curveLength: 300,
      canvasWidth: 1500,
      density: 2,
      spanJitter: 0.04,
      seed: 123,
    });

    expect(wide.length).toBeGreaterThan(narrow.length);
    expect(denser.length).toBeGreaterThan(wide.length);
  });

  it('soft shape line specs are deterministic for the same seed', () => {
    const a = createSoftShapeLineSpecs({
      halfWidth: 30,
      curveLength: 300,
      canvasWidth: 1500,
      density: 2,
      spanJitter: 0.04,
      seed: 987,
    });
    const b = createSoftShapeLineSpecs({
      halfWidth: 30,
      curveLength: 300,
      canvasWidth: 1500,
      density: 2,
      spanJitter: 0.04,
      seed: 987,
    });

    expect(a).toEqual(b);
  });

  it('higher brush span jitter increases soft shape line cutoff spread', () => {
    const low = createSoftShapeLineSpecs({
      halfWidth: 30,
      curveLength: 300,
      canvasWidth: 1500,
      density: 2,
      spanJitter: 0.02,
      seed: 456,
    });
    const high = createSoftShapeLineSpecs({
      halfWidth: 30,
      curveLength: 300,
      canvasWidth: 1500,
      density: 2,
      spanJitter: 0.2,
      seed: 456,
    });
    const variability = (values: ReturnType<typeof createSoftShapeLineSpecs>) => {
      const starts = values.map((value) => value.tStart);
      const mean = starts.reduce((sum, value) => sum + value, 0) / starts.length;
      return starts.reduce((sum, value) => sum + Math.abs(value - mean), 0) / starts.length;
    };

    expect(variability(high)).toBeGreaterThan(variability(low));
  });

  it('soft shape line specs produce varied gaussian cutoffs', () => {
    const specs = createSoftShapeLineSpecs({
      halfWidth: 30,
      curveLength: 300,
      canvasWidth: 1500,
      density: 2,
      spanJitter: 0.08,
      seed: 654,
    });
    const starts = specs.map((spec) => spec.tStart);
    const ends = specs.map((spec) => spec.tEnd);

    expect(Math.min(...starts)).toBeLessThan(0.05);
    expect(Math.max(...ends)).toBeGreaterThan(0.9);
    expect(new Set(starts.map((value) => value.toFixed(3))).size).toBeGreaterThan(10);
  });

  it('square mode tiles the full curve into adjacent width-matched segments', () => {
    const ranges = createSegmentRanges({
      points: linePoints(21, 5),
      pointCount: 21,
      width: 20,
      stepLength: 5,
      segmentMode: 'square',
      segmentCountPerSide: 3,
      segmentSpan: 0.2,
      segmentSpanVariance: 0.05,
      centerBodyBias: 0.7,
      segmentSymmetry: 0.8,
      chunkMinScale: 1,
      chunkMaxScale: 5,
      chunkSkew: 0,
      rnd: () => 0.5,
    });

    expect(ranges.every((range) => range.role === 'overlay')).toBe(true);
    expect(ranges[0]).toEqual({ startIdx: 0, endIdx: 4, role: 'overlay' });
    expect(ranges.at(-1)?.endIdx).toBe(20);
    for (let i = 1; i < ranges.length; i++) {
      expect(ranges[i]!.startIdx).toBe(ranges[i - 1]!.endIdx);
    }
  });

  it('square mode merges a tiny remainder into the final segment', () => {
    const ranges = createSquareSegmentRanges({
      points: linePoints(10, 5),
      width: 20,
    });

    expect(ranges).toEqual([
      { startIdx: 0, endIdx: 4, role: 'overlay' },
      { startIdx: 4, endIdx: 9, role: 'overlay' },
    ]);
  });

  it('chunkedBlocks partitions the full curve into contiguous full-width chunks', () => {
    const ranges = createSegmentRanges({
      points: linePoints(40),
      pointCount: 40,
      width: 20,
      stepLength: 5,
      segmentMode: 'chunkedBlocks',
      segmentCountPerSide: 3,
      segmentSpan: 0.18,
      segmentSpanVariance: 0.05,
      centerBodyBias: 0.72,
      segmentSymmetry: 0.55,
      chunkMinScale: 1,
      chunkMaxScale: 2,
      chunkSkew: 0,
      rnd: () => 0.5,
    });

    expect(ranges.every((range) => range.role === 'overlay')).toBe(true);
    expect(ranges[0]?.startIdx).toBe(0);
    expect(ranges.at(-1)?.endIdx).toBe(39);
    for (let i = 1; i < ranges.length; i++) {
      expect(ranges[i]!.startIdx).toBe(ranges[i - 1]!.endIdx);
    }
  });

  it('chunkedBlocks length scale maps from curve width and step length', () => {
    const ranges = createChunkedBlockRanges({
      pointCount: 30,
      width: 20,
      stepLength: 5,
      chunkMinScale: 1,
      chunkMaxScale: 1,
      chunkSkew: 0,
      rnd: () => 0.5,
    });

    expect(ranges[0]).toEqual({ startIdx: 0, endIdx: 4, role: 'overlay' });
  });

  it('chunkedBlocks skew biases toward shorter chunks when negative', () => {
    const shortBiased = createChunkedBlockRanges({
      pointCount: 50,
      width: 20,
      stepLength: 5,
      chunkMinScale: 1,
      chunkMaxScale: 5,
      chunkSkew: -1,
      rnd: () => 0.5,
    });
    const longBiased = createChunkedBlockRanges({
      pointCount: 50,
      width: 20,
      stepLength: 5,
      chunkMinScale: 1,
      chunkMaxScale: 5,
      chunkSkew: 1,
      rnd: () => 0.5,
    });

    expect(shortBiased[0]!.endIdx).toBeLessThan(longBiased[0]!.endIdx);
  });
});
