import { describe, expect, it } from 'vitest';
import {
  componentAdjacencyGraph,
  connectedComponents,
  connectedEmptyComponents,
  connectedOccupiedComponents,
  createGridOccupancy,
  floodFillRegion,
} from '../../src/lib/layout/index.ts';

describe('layout components', () => {
  it('flood-fills the start value by default and reports bounds', () => {
    const grid = createGridOccupancy({ columns: 3, rows: 3 });
    grid.values.set([
      1, 1, 0,
      0, 1, 0,
      1, 0, 0,
    ]);

    const region = floodFillRegion(grid, { col: 0, row: 0 });

    expect(region?.area).toBe(3);
    expect(region?.value).toBe(1);
    expect(region?.bounds).toEqual({ col: 0, row: 0, columns: 2, rows: 2 });
    expect(region?.cells).toEqual([
      { col: 0, row: 0 },
      { col: 1, row: 0 },
      { col: 1, row: 1 },
    ]);
  });

  it('labels all matching components but separates included ids by min area', () => {
    const grid = createGridOccupancy({ columns: 4, rows: 2 });
    grid.values.set([
      1, 1, 0, 1,
      0, 0, 0, 1,
    ]);

    const result = connectedComponents(grid, { value: 1, minArea: 3 });

    expect(result.componentCount).toBe(2);
    expect(result.components.map((component) => component.area)).toEqual([2, 2]);
    expect(result.includedComponentIds).toEqual([]);
    expect([...result.labels]).toEqual([
      1, 1, -1, 2,
      -1, -1, -1, 2,
    ]);
  });

  it('builds adjacency across result sets and never within one result', () => {
    const grid = createGridOccupancy({ columns: 2, rows: 1 });
    grid.values.set([1, 0]);

    const occupied = connectedOccupiedComponents(grid);
    const empty = connectedEmptyComponents(grid);

    expect(componentAdjacencyGraph([occupied]).edges).toEqual([]);

    const graph = componentAdjacencyGraph([empty, occupied]);
    expect(graph.componentCount).toBe(2);
    expect(graph.edges).toHaveLength(1);
    expect(graph.edges[0]?.a.value).toBe(0);
    expect(graph.edges[0]?.b.value).toBe(1);
  });
});
