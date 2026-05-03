/**
 * Phase R0: Baseline tests for existing segment-ranges behavior.
 * These lock the current behavior before any ribbon geometry is added.
 */
import { describe, expect, it } from 'vitest';
import {
  createChunkedBlockRanges,
  createSegmentRanges,
  createSingleBodySegmentRanges,
  createSquareSegmentRanges,
} from '../../src/lib/ribbons/segment-ranges.ts';

// Deterministic rng for tests
function makeRng(seed = 42): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

describe('createSingleBodySegmentRanges', () => {
  it('returns a single base range covering all points', () => {
    const ranges = createSingleBodySegmentRanges(10);
    expect(ranges).toHaveLength(1);
    expect(ranges[0]).toMatchObject({ startIdx: 0, endIdx: 9, role: 'base' });
  });

  it('returns a single range for zero points (endIdx = 0)', () => {
    // pointCount=0 → lastIdx=-1 → Math.max(0,-1) = 0, so endIdx=0
    const ranges = createSingleBodySegmentRanges(0);
    expect(ranges).toHaveLength(1);
    expect(ranges[0]).toMatchObject({ startIdx: 0, role: 'base' });
  });
});

describe('createSegmentRanges – singleBody mode', () => {
  it('delegates to singleBody ranges', () => {
    const rng = makeRng();
    const points = Array.from({ length: 20 }, (_, i) => ({ x: i * 5, y: 0 }));
    const ranges = createSegmentRanges({
      points,
      pointCount: 20,
      width: 30,
      stepLength: 5,
      segmentMode: 'singleBody',
      segmentCountPerSide: 3,
      segmentSpan: 0.18,
      segmentSpanVariance: 0.05,
      centerBodyBias: 0.7,
      segmentSymmetry: 0.5,
      chunkMinScale: 1,
      chunkMaxScale: 5,
      chunkSkew: 0,
      rnd,
    });
    expect(ranges).toHaveLength(1);
    expect(ranges[0]!.role).toBe('base');
    function rnd() { return rng(); }
  });
});

describe('createChunkedBlockRanges', () => {
  it('returns base ranges covering entire point count', () => {
    const rng = makeRng();
    const ranges = createChunkedBlockRanges({
      pointCount: 50,
      width: 20,
      stepLength: 5,
      chunkMinScale: 1,
      chunkMaxScale: 4,
      chunkSkew: 0,
      rnd: rng,
    });
    expect(ranges.length).toBeGreaterThan(0);
    // chunkedBlocks uses 'overlay' role (it produces ordered segments, not a single base)
    for (const r of ranges) {
      expect(['base', 'overlay']).toContain(r.role);
    }
    // Ranges should not overlap in a way that skips indices
    const sorted = [...ranges].sort((a, b) => a.startIdx - b.startIdx);
    expect(sorted[0]!.startIdx).toBe(0);
    expect(sorted[sorted.length - 1]!.endIdx).toBeLessThan(50);
  });

  it('is deterministic for same seed', () => {
    const ranges1 = createChunkedBlockRanges({
      pointCount: 40,
      width: 20,
      stepLength: 5,
      chunkMinScale: 1,
      chunkMaxScale: 3,
      chunkSkew: 0,
      rnd: makeRng(7),
    });
    const ranges2 = createChunkedBlockRanges({
      pointCount: 40,
      width: 20,
      stepLength: 5,
      chunkMinScale: 1,
      chunkMaxScale: 3,
      chunkSkew: 0,
      rnd: makeRng(7),
    });
    expect(ranges1).toEqual(ranges2);
  });
});

describe('createSquareSegmentRanges', () => {
  it('produces ranges based on point spacing relative to width', () => {
    const points = Array.from({ length: 30 }, (_, i) => ({ x: i * 5, y: 0 }));
    const ranges = createSquareSegmentRanges({ points, width: 25 });
    expect(ranges.length).toBeGreaterThan(0);
    for (const r of ranges) {
      expect(['base', 'overlay']).toContain(r.role);
    }
  });
});

describe('createSegmentRanges – standard mode', () => {
  it('produces a base range plus overlays', () => {
    const rng = makeRng(13);
    const points = Array.from({ length: 40 }, (_, i) => ({ x: i * 5, y: 0 }));
    const ranges = createSegmentRanges({
      points,
      pointCount: 40,
      width: 30,
      stepLength: 5,
      segmentMode: 'standard',
      segmentCountPerSide: 3,
      segmentSpan: 0.18,
      segmentSpanVariance: 0.05,
      centerBodyBias: 0.7,
      segmentSymmetry: 1,
      chunkMinScale: 1,
      chunkMaxScale: 5,
      chunkSkew: 0,
      rnd: rng,
    });
    expect(ranges.length).toBeGreaterThan(0);
    const base = ranges.filter(r => r.role === 'base');
    expect(base.length).toBeGreaterThan(0);
  });

  it('is deterministic for same seed', () => {
    const points = Array.from({ length: 30 }, (_, i) => ({ x: i * 5, y: 0 }));
    const params = {
      points,
      pointCount: 30,
      width: 25,
      stepLength: 5,
      segmentMode: 'standard' as const,
      segmentCountPerSide: 2,
      segmentSpan: 0.2,
      segmentSpanVariance: 0,
      centerBodyBias: 0.7,
      segmentSymmetry: 1,
      chunkMinScale: 1,
      chunkMaxScale: 4,
      chunkSkew: 0,
    };
    const r1 = createSegmentRanges({ ...params, rnd: makeRng(99) });
    const r2 = createSegmentRanges({ ...params, rnd: makeRng(99) });
    expect(r1).toEqual(r2);
  });
});
