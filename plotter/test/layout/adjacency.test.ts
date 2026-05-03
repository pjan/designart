import { describe, expect, it } from 'vitest';
import {
  buildRectAdjacencyGraph,
  connectedRectComponents,
  rectsAdjacent,
} from '../../src/lib/layout/index.ts';

describe('layout adjacency', () => {
  it('detects edge, corner, overlap, and separated rects', () => {
    expect(rectsAdjacent(
      { col: 0, row: 0, columns: 2, rows: 2, id: 'a' },
      { col: 2, row: 0, columns: 2, rows: 2, id: 'b' },
    )).toMatchObject({ a: 'a', b: 'b', kind: 'edge', direction: 'right', sharedLength: 2 });
    expect(rectsAdjacent(
      { col: 0, row: 0, columns: 1, rows: 1 },
      { col: 1, row: 1, columns: 1, rows: 1 },
      'touching',
    )?.kind).toBe('corner');
    expect(rectsAdjacent(
      { col: 0, row: 0, columns: 2, rows: 2 },
      { col: 1, row: 1, columns: 2, rows: 2 },
    )?.kind).toBe('overlap');
    expect(rectsAdjacent(
      { col: 0, row: 0, columns: 1, rows: 1 },
      { col: 3, row: 3, columns: 1, rows: 1 },
    )).toBeNull();
  });

  it('builds graphs with deterministic generated ids', () => {
    const graph = buildRectAdjacencyGraph([
      { col: 0, row: 0, columns: 1, rows: 1 },
      { col: 1, row: 0, columns: 1, rows: 1 },
      { col: 5, row: 0, columns: 1, rows: 1 },
    ]);
    expect(graph.nodes).toEqual(['0', '1', '2']);
    expect(graph.edges).toHaveLength(1);
    expect(connectedRectComponents(graph)).toEqual([['0', '1'], ['2']]);
    expect(() => buildRectAdjacencyGraph([
      { col: 0, row: 0, columns: 1, rows: 1, id: 'x' },
      { col: 1, row: 0, columns: 1, rows: 1, id: 'x' },
    ])).toThrow(/Duplicate/);
  });
});
