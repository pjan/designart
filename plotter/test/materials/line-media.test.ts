import { describe, expect, it } from 'vitest';
import { pencilLineMarks, crayonLineMarks } from '../../src/lib/materials';
import type { Polyline } from '../../src/lib/paths';
import { createRandomStream } from '../../src/lib/random';

function rng(seed = 1) {
  return createRandomStream(seed, 'line-media.test');
}

const straightPath: Polyline = [
  { x: 0, y: 0 },
  { x: 50, y: 0 },
  { x: 100, y: 0 },
];

const shortPath: Polyline = [
  { x: 0, y: 0 },
  { x: 5, y: 0 },
];

describe('pencilLineMarks', () => {
  it('is deterministic for the same seed', () => {
    const a = pencilLineMarks(straightPath, {}, rng(7));
    const b = pencilLineMarks(straightPath, {}, rng(7));
    expect(a).toEqual(b);
  });

  it('generates marks along path within expected bounds plus jitter', () => {
    const jitter = 1.5;
    const marks = pencilLineMarks(straightPath, { jitter }, rng(2));
    expect(marks.length).toBeGreaterThan(0);
    for (const mark of marks) {
      if (mark.kind === 'dot') {
        expect(mark.center.x).toBeGreaterThanOrEqual(-jitter - 1);
        expect(mark.center.x).toBeLessThanOrEqual(100 + jitter + 1);
        expect(mark.center.y).toBeGreaterThanOrEqual(-jitter - 1);
        expect(mark.center.y).toBeLessThanOrEqual(jitter + 1);
      }
    }
  });

  it('returns empty array for degenerate path', () => {
    expect(pencilLineMarks([], {}, rng(1))).toEqual([]);
    expect(pencilLineMarks([{ x: 0, y: 0 }], {}, rng(1))).toEqual([]);
  });

  it('respects density option', () => {
    const low = pencilLineMarks(straightPath, { density: 1 }, rng(1));
    const high = pencilLineMarks(straightPath, { density: 10 }, rng(1));
    expect(high.length).toBeGreaterThan(low.length);
  });
});

describe('crayonLineMarks', () => {
  it('is deterministic for the same seed', () => {
    const a = crayonLineMarks(straightPath, {}, rng(3));
    const b = crayonLineMarks(straightPath, {}, rng(3));
    expect(a).toEqual(b);
  });

  it('creates higher density than pencil with same path and default options', () => {
    const pencil = pencilLineMarks(straightPath, {}, rng(5));
    const crayon = crayonLineMarks(straightPath, {}, rng(5));
    expect(crayon.length).toBeGreaterThan(pencil.length);
  });

  it('produces marks even on short paths', () => {
    const marks = crayonLineMarks(shortPath, {}, rng(1));
    expect(marks.length).toBeGreaterThan(0);
  });

  it('returns empty array for degenerate path', () => {
    expect(crayonLineMarks([], {}, rng(1))).toEqual([]);
  });

  it('waxGapProbability reduces mark count', () => {
    const noGaps = crayonLineMarks(straightPath, { waxGapProbability: 0 }, rng(1));
    const manyGaps = crayonLineMarks(straightPath, { waxGapProbability: 0.5 }, rng(1));
    // Statistically fewer with gaps, but allow some tolerance
    expect(manyGaps.length).toBeLessThan(noGaps.length);
  });
});
