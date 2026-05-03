import { describe, expect, it } from 'vitest';
import { buildRibbonChunks } from '../../src/lib/ribbons/chunks.ts';
import { buildRibbonGeometry } from '../../src/lib/ribbons/geometry.ts';
import { triangulateRibbon, triangulateRibbonChunk } from '../../src/lib/ribbons/triangulate.ts';

describe('ribbon triangulation', () => {
  it('creates two vertices per spine point and quad triangles between pairs', () => {
    const ribbon = buildRibbonGeometry(
      [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 20, y: 0 }],
      { width: { type: 'constant', width: 4 } },
    );
    const mesh = triangulateRibbon(ribbon);
    expect(mesh.vertices).toHaveLength(6);
    expect(mesh.indices).toHaveLength(12);
    expect(mesh.vertices[0]!.lateralD).toBe(1);
    expect(mesh.vertices[1]!.lateralD).toBe(-1);
  });

  it('propagates opacity samples to vertices', () => {
    const ribbon = buildRibbonGeometry(
      [{ x: 0, y: 0 }, { x: 10, y: 0 }],
      {
        width: { type: 'constant', width: 4 },
        opacityProfile: { type: 'constant', width: 0.4 },
      },
    );
    const mesh = triangulateRibbon(ribbon);
    expect(mesh.vertices[0]!.opacity).toBeCloseTo(0.4);
    expect(mesh.vertices[1]!.opacity).toBeCloseTo(0.4);
  });

  it('can reset v per chunk', () => {
    const ribbon = buildRibbonGeometry(
      [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 20, y: 0 }, { x: 30, y: 0 }],
      { width: { type: 'constant', width: 4 } },
    );
    const [chunk] = buildRibbonChunks(ribbon, [{ startIdx: 1, endIdx: 3, role: 'base' }]);
    const mesh = triangulateRibbonChunk(chunk!, { chunkLocalV: true });
    expect(mesh.vertices[0]!.uv[1]).toBeCloseTo(0);
    expect(mesh.vertices[mesh.vertices.length - 1]!.uv[1]).toBeCloseTo(1);
  });
});
