import { describe, expect, it } from 'vitest';
import {
  clipSegmentToFillRegion,
  fillRegionBounds,
  fillRegionContains,
  fillRegionOutline,
} from '../../src/lib/fills';
import { scalarFieldFromSampler } from '../../src/lib/scalarfield';

describe('fill region helpers', () => {
  it('computes bounds, containment, and outlines without mutating regions', () => {
    const rect = { kind: 'rect' as const, rect: { x: 10, y: 20, width: 30, height: 40 } };
    expect(fillRegionBounds(rect)).toEqual({ minX: 10, minY: 20, maxX: 40, maxY: 60 });
    expect(fillRegionContains(rect, { x: 10, y: 20 })).toBe(true);
    expect(fillRegionContains(rect, { x: 9, y: 20 })).toBe(false);
    expect(fillRegionOutline(rect)).toEqual([
      { x: 10, y: 20 },
      { x: 40, y: 20 },
      { x: 40, y: 60 },
      { x: 10, y: 60 },
    ]);

    const circle = { kind: 'circle' as const, circle: { type: 'circle' as const, center: { x: 0, y: 0 }, radius: 10 } };
    expect(fillRegionBounds(circle)).toEqual({ minX: -10, minY: -10, maxX: 10, maxY: 10 });
    expect(fillRegionContains(circle, { x: 10, y: 0 })).toBe(true);
    expect(fillRegionOutline(circle, { segments: 8 })).toHaveLength(8);

    const mask = {
      kind: 'scalarMask' as const,
      bounds: { minX: 0, minY: 0, maxX: 10, maxY: 10 },
      field: scalarFieldFromSampler((x) => x / 10, { kind: 'formula', rangeKind: 'unit' }),
      threshold: 0.5,
    };
    expect(fillRegionContains(mask, { x: 6, y: 5 })).toBe(true);
    expect(fillRegionContains(mask, { x: 4, y: 5 })).toBe(false);
  });

  it('clips line segments with step, shorten, and minimum length options', () => {
    const region = { kind: 'rect' as const, rect: { x: 0, y: 0, width: 10, height: 10 } };
    const clipped = clipSegmentToFillRegion(
      { a: { x: -5, y: 5 }, b: { x: 15, y: 5 } },
      region,
      { step: 1, shortenBy: 1, minSegmentLength: 4 },
    );

    expect(clipped).toHaveLength(1);
    expect(clipped[0]?.points[0]?.x).toBeCloseTo(1);
    expect(clipped[0]?.points.at(-1)?.x).toBeCloseTo(9);
    expect(clipped[0]?.points[0]?.x).toBeLessThan(clipped[0]?.points.at(-1)?.x ?? -Infinity);
  });
});
