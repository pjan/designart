import { describe, expect, it } from 'vitest';
import { applyGlaze, applyNeighborWash, fogMarks } from '../../src/lib/materials';
import { runtime, sampleBuffer } from './helpers';

describe('materials wash', () => {
  it('applies neighbor wash deterministically', () => {
    const input = sampleBuffer();
    expect(applyNeighborWash(input, { passes: 1, mix: 0.3 }, runtime(3)).data)
      .toEqual(applyNeighborWash(input, { passes: 1, mix: 0.3 }, runtime(3)).data);
  });

  it('applies glaze and generates fog marks', () => {
    const input = sampleBuffer();
    expect(applyGlaze(input, { color: '#003366', opacity: 0.3 }).data).toHaveLength(input.data.length);
    const marks = fogMarks({
      bounds: { minX: 0, minY: 0, maxX: 100, maxY: 100 },
      cellSize: 10,
      threshold: [0, 1],
      radius: [3, 8],
      countLimit: 5,
    }, runtime(1));
    expect(marks.length).toBe(5);
  });
});
