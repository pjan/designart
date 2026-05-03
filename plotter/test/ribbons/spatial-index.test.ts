import { describe, expect, it } from 'vitest';
import { buildRibbonChunks } from '../../src/lib/ribbons/chunks.ts';
import { buildRibbonGeometry } from '../../src/lib/ribbons/geometry.ts';
import { buildRibbonSpatialIndex } from '../../src/lib/ribbons/spatial-index.ts';

describe('RibbonSpatialIndex', () => {
  it('detects candidate points that are too close to ribbon edges', () => {
    const ribbon = buildRibbonGeometry(
      [{ x: 0, y: 0 }, { x: 50, y: 0 }],
      { width: { type: 'constant', width: 10 } },
    );
    const chunks = buildRibbonChunks(ribbon, [{ startIdx: 0, endIdx: 1, role: 'base' }]);
    const index = buildRibbonSpatialIndex(chunks, { cellSize: 8 });

    expect(index.isTooClose({ x: 25, y: 5 }, 1, 1)).toBe(true);
    expect(index.isTooClose({ x: 25, y: 25 }, 1, 1)).toBe(false);
  });

  it('supports inserting chunks after construction', () => {
    const ribbon = buildRibbonGeometry(
      [{ x: 0, y: 0 }, { x: 20, y: 0 }],
      { width: { type: 'constant', width: 4 } },
    );
    const [chunk] = buildRibbonChunks(ribbon, [{ startIdx: 0, endIdx: 1, role: 'base' }]);
    const index = buildRibbonSpatialIndex([], { cellSize: 8 });
    index.insert(chunk!);

    expect(index.isTooClose({ x: 10, y: 2 }, 0.5, 0.5)).toBe(true);
  });
});
