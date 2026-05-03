import { describe, expect, it } from 'vitest';
import { createRandomStream } from '../../src/lib/random/index.ts';
import {
  flattenSubdivision,
  splitGridRect,
  splitGridRectByRatios,
  subdivideGridRect,
} from '../../src/lib/layout/index.ts';

describe('layout subdivision', () => {
  it('splits grid rects by coordinate', () => {
    expect(splitGridRect({ col: 0, row: 0, columns: 10, rows: 4 }, 'vertical', 3).parts).toEqual([
      { col: 0, row: 0, columns: 3, rows: 4 },
      { col: 3, row: 0, columns: 7, rows: 4 },
    ]);
  });

  it('normalizes ratios and rejects zero ratios', () => {
    const split = splitGridRectByRatios({ col: 0, row: 0, columns: 10, rows: 3 }, 'vertical', [0.3, 0.3, 0.3]);
    expect(split.parts.map((part) => part.columns)).toEqual([3, 3, 4]);
    expect(() => splitGridRectByRatios({ col: 0, row: 0, columns: 10, rows: 3 }, 'vertical', [1, 0])).toThrow();
  });

  it('builds deterministic depth-index node ids', () => {
    const node = subdivideGridRect(
      { col: 0, row: 0, columns: 8, rows: 4 },
      { maxDepth: 2, splitPolicy: 'alternating', ratio: 0.5 },
    );
    expect(node.id).toBe('0');
    expect(node.children.map((child) => child.id)).toEqual(['0-0', '0-1']);
    expect(flattenSubdivision(node)).toHaveLength(4);
  });

  it('supports seeded random subdivision', () => {
    const runtime = { rng: createRandomStream(44, 'layout') };
    const a = subdivideGridRect({ col: 0, row: 0, columns: 8, rows: 8 }, { maxDepth: 2, splitPolicy: 'random', ratio: [0.35, 0.65] }, runtime);
    const b = subdivideGridRect({ col: 0, row: 0, columns: 8, rows: 8 }, { maxDepth: 2, splitPolicy: 'random', ratio: [0.35, 0.65] }, { rng: createRandomStream(44, 'layout') });
    expect(flattenSubdivision(a)).toEqual(flattenSubdivision(b));
  });
});
