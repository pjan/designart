import { describe, expect, it } from 'vitest';
import { scalarFieldFromSampler } from '../../src/lib/scalarfield';
import {
  brushStreaksInAABB,
  microdotMarks,
  particleTrailMarks,
  pigmentDotsAlongSegment,
  ringTextureMarks,
  scratchMarks,
  speckleMarks,
  sparkleMarks,
} from '../../src/lib/materials';
import { runtime } from './helpers';

const bounds = { minX: 0, minY: 0, maxX: 100, maxY: 100 };

describe('materials mark generation', () => {
  it('generates bounded marks deterministically', () => {
    const a = speckleMarks({ bounds, count: 5, radius: [1, 2], opacity: [0.2, 0.4] }, runtime(2));
    const b = speckleMarks({ bounds, count: 5, radius: [1, 2], opacity: [0.2, 0.4] }, runtime(2));
    expect(a).toEqual(b);
    expect(a[0]?.center.x).toBeGreaterThanOrEqual(0);
  });

  it('supports all mark families', () => {
    expect(microdotMarks({ bounds, count: 2, radius: [1, 1], opacity: [0.1, 0.2] }, runtime(1))).toHaveLength(2);
    expect(sparkleMarks({ bounds, count: 2, radius: [1, 2], opacity: [0.1, 0.2], clusterSize: [2, 2] }, runtime(1))).toHaveLength(4);
    expect(scratchMarks({ bounds, count: 2, length: [5, 8], width: [1, 2], opacity: [0.1, 0.2] }, runtime(1))).toHaveLength(2);
    expect(pigmentDotsAlongSegment({ a: { x: 0, y: 0 }, b: { x: 10, y: 0 }, count: 3, offset: [1, 2], radius: [1, 1], opacity: [0.1, 0.2] }, runtime(1))).toHaveLength(3);
    expect(brushStreaksInAABB({ bounds, count: 2, width: [1, 2], length: [8, 12] }, runtime(1))).toHaveLength(2);
    expect(ringTextureMarks({ bounds, count: 2, rx: [3, 4], ry: [2, 3], strokeWidth: [1, 1], opacity: [0.1, 0.2] }, runtime(1))).toHaveLength(2);
    expect(particleTrailMarks({ starts: [{ x: 0, y: 0 }], direction: 0, length: [10, 10], steps: [3, 3], radius: [1, 1], opacity: [0.6, 0.1] }, runtime(1))[0]?.points).toHaveLength(3);
  });

  it('applies drybrush opacity modulation', () => {
    const field = scalarFieldFromSampler(() => 0, { kind: 'constant', rangeKind: 'unit' });
    const mark = speckleMarks({
      bounds,
      count: 1,
      radius: [1, 1],
      opacity: [1, 1],
      paperHeightField: field,
      drybrushThreshold: 0.5,
      drybrushSoftness: 0.1,
    }, runtime(1))[0];
    expect(mark?.opacity).toBe(0);
  });
});
