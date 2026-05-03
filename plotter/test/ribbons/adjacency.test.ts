import { describe, expect, it } from 'vitest';
import { deriveRibbonChunkAdjacency } from '../../src/lib/ribbons/adjacency.ts';
import { buildRibbonChunks } from '../../src/lib/ribbons/chunks.ts';
import { buildRibbonGeometry } from '../../src/lib/ribbons/geometry.ts';

describe('deriveRibbonChunkAdjacency', () => {
  it('returns new chunks with computed adjacency', () => {
    const a = buildRibbonGeometry(
      [{ x: 0, y: 0 }, { x: 40, y: 0 }],
      { width: { type: 'constant', width: 4 } },
    );
    const b = buildRibbonGeometry(
      [{ x: 0, y: 10 }, { x: 40, y: 10 }],
      { width: { type: 'constant', width: 4 } },
    );
    const chunks = [
      ...buildRibbonChunks(a, [{ startIdx: 0, endIdx: 1, role: 'base' }], { curveId: 'a' }),
      ...buildRibbonChunks(b, [{ startIdx: 0, endIdx: 1, role: 'base' }], { curveId: 'b' }),
    ];

    const withAdjacency = deriveRibbonChunkAdjacency(chunks, { searchRadius: 20, sampleCount: 3 });
    expect(withAdjacency[0]!.adjacencyComputed).toBe(true);
    expect(chunks[0]!.adjacencyComputed).toBe(false);
    expect(withAdjacency[0]!.adjacency?.leftNeighborDistance).not.toBeNull();
  });

  it('uses null when no neighbor is within search radius', () => {
    const ribbon = buildRibbonGeometry(
      [{ x: 0, y: 0 }, { x: 40, y: 0 }],
      { width: { type: 'constant', width: 4 } },
    );
    const chunks = buildRibbonChunks(ribbon, [{ startIdx: 0, endIdx: 1, role: 'base' }], { curveId: 'a' });
    const withAdjacency = deriveRibbonChunkAdjacency(chunks, { searchRadius: 5 });

    expect(withAdjacency[0]!.adjacency?.leftNeighborDistance).toBeNull();
    expect(withAdjacency[0]!.adjacency?.rightNeighborDistance).toBeNull();
  });
});
