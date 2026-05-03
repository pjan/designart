import { describe, expect, it } from 'vitest';
import { buildRibbonGeometry } from '../../src/lib/ribbons/geometry.ts';
import { buildRibbonChunks } from '../../src/lib/ribbons/chunks.ts';

function ribbon() {
  return buildRibbonGeometry(
    Array.from({ length: 6 }, (_, i) => ({ x: i * 10, y: 0 })),
    { width: { type: 'constant', width: 6 } },
  );
}

describe('buildRibbonChunks', () => {
  it('builds chunks from inclusive segment ranges', () => {
    const chunks = buildRibbonChunks(ribbon(), [
      { startIdx: 0, endIdx: 2, role: 'base' },
      { startIdx: 2, endIdx: 5, role: 'overlay' },
    ], { curveId: 'curve-a' });

    expect(chunks).toHaveLength(2);
    expect(chunks[0]!.chunkId).toBe('curve-a:0');
    expect(chunks[0]!.spine).toHaveLength(3);
    expect(chunks[0]!.geometry.leftEdge).toHaveLength(3);
    expect(chunks[0]!.adjacencyComputed).toBe(false);
  });

  it('clamps out-of-range indices', () => {
    const chunks = buildRibbonChunks(ribbon(), [
      { startIdx: -10, endIdx: 99, role: 'base' },
    ]);
    expect(chunks).toHaveLength(1);
    expect(chunks[0]!.range.startIdx).toBe(0);
    expect(chunks[0]!.range.endIdx).toBe(5);
  });
});
