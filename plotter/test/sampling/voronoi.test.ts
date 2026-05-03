import { describe, expect, it } from 'vitest';
import { polygonArea, pointInPolygon, type Rect, type Vec2 } from '../../src/lib/geometry';
import { lloydRelaxation, voronoiCells, voronoiDiagram } from '../../src/lib/sampling';

const bounds: Rect = { x: 0, y: 0, width: 10, height: 10 };

function expectPointClose(actual: Vec2, expected: Vec2, precision = 8): void {
  expect(actual.x).toBeCloseTo(expected.x, precision);
  expect(actual.y).toBeCloseTo(expected.y, precision);
}

describe('sampling voronoi', () => {
  it('returns an empty diagram for empty input', () => {
    const diagram = voronoiDiagram([], bounds);

    expect(diagram.bounds).toEqual(bounds);
    expect(diagram.sites).toEqual([]);
    expect(diagram.sourceIndices).toEqual([]);
    expect(diagram.cells).toEqual([]);
    expect(diagram.edges).toEqual([]);
    expect(diagram.delaunay).toEqual({ vertices: [], triangles: [], halfedges: [], hull: [], sourceIndices: [] });
    expect(voronoiCells([], bounds)).toEqual([]);
  });

  it('returns the full bounds cell for one site', () => {
    const diagram = voronoiDiagram([{ x: 3, y: 4 }], bounds);

    expect(diagram.cells).toHaveLength(1);
    expect(diagram.cells[0]?.polygon).toEqual([
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 10 },
      { x: 0, y: 10 },
    ]);
    expect(diagram.cells[0]?.neighbors).toEqual([]);
    expect(diagram.edges).toHaveLength(4);
    expect(diagram.edges.every((edge) => edge.boundary && edge.cellB === null)).toBe(true);
  });

  it('splits two sites by the perpendicular bisector', () => {
    const diagram = voronoiDiagram([
      { x: 2, y: 5 },
      { x: 8, y: 5 },
    ], bounds);

    expect(diagram.cells).toHaveLength(2);
    expect(diagram.cells[0]?.area).toBeCloseTo(50, 8);
    expect(diagram.cells[1]?.area).toBeCloseTo(50, 8);
    expect(diagram.cells[0]?.polygon.every((point) => point.x <= 5 + 1e-8)).toBe(true);
    expect(diagram.cells[1]?.polygon.every((point) => point.x >= 5 - 1e-8)).toBe(true);
    expect(diagram.edges.filter((edge) => !edge.boundary)).toHaveLength(1);
    expect(diagram.cells[0]?.neighbors).toEqual([1]);
    expect(diagram.cells[1]?.neighbors).toEqual([0]);
  });

  it('collapses duplicate sites and preserves the first source index', () => {
    const diagram = voronoiDiagram([
      { x: 3, y: 3 },
      { x: 3, y: 3 },
      { x: 8, y: 8 },
    ], bounds);

    expect(diagram.sites).toHaveLength(2);
    expect(diagram.sourceIndices).toEqual([0, 2]);
    expect(diagram.cells.map((cell) => cell.sourceIndex)).toEqual([0, 2]);
  });

  it('handles collinear sites without requiring Delaunay triangles', () => {
    const diagram = voronoiDiagram([
      { x: 2, y: 5 },
      { x: 5, y: 5 },
      { x: 8, y: 5 },
    ], bounds);

    expect(diagram.delaunay.triangles).toEqual([]);
    expect(diagram.cells).toHaveLength(3);
    expect(diagram.cells.every((cell) => cell.area > 0)).toBe(true);
    expect(diagram.cells.reduce((sum, cell) => sum + cell.area, 0)).toBeCloseTo(100, 8);
  });

  it('keeps empty clipped cells to preserve site indexing', () => {
    const diagram = voronoiDiagram([
      { x: 5, y: 5 },
      { x: 100, y: 100 },
      { x: 101, y: 101 },
    ], bounds);

    expect(diagram.cells).toHaveLength(3);
    expect(diagram.cells.some((cell) => cell.polygon.length === 0 && cell.area === 0)).toBe(true);
    for (const cell of diagram.cells) {
      if (cell.polygon.length === 0) expect(cell.centroid).toEqual(cell.site);
    }
  });

  it('returns open cell rings contained in bounds', () => {
    const cells = voronoiCells([
      { x: 2, y: 2 },
      { x: 8, y: 2 },
      { x: 5, y: 8 },
    ], bounds);

    expect(cells).toHaveLength(3);
    for (const cell of cells) {
      expect(cell.length).toBeGreaterThanOrEqual(3);
      expect(cell[0]).not.toEqual(cell[cell.length - 1]);
      for (const point of cell) {
        expect(point.x).toBeGreaterThanOrEqual(bounds.x - 1e-8);
        expect(point.x).toBeLessThanOrEqual(bounds.x + bounds.width + 1e-8);
        expect(point.y).toBeGreaterThanOrEqual(bounds.y - 1e-8);
        expect(point.y).toBeLessThanOrEqual(bounds.y + bounds.height + 1e-8);
      }
    }
  });

  it('moves one outside site to the clipped cell centroid during Lloyd relaxation', () => {
    const input = [{ x: -10, y: -10 }];
    const relaxed = lloydRelaxation(input, bounds, { iterations: 1 });

    expectPointClose(relaxed[0] as Vec2, { x: 5, y: 5 });
    expect(input).toEqual([{ x: -10, y: -10 }]);
  });

  it('returns cloned unique sites for zero Lloyd iterations', () => {
    const input = [
      { x: 1, y: 1 },
      { x: 1, y: 1 },
      { x: 9, y: 9 },
    ];
    const relaxed = lloydRelaxation(input, bounds, { iterations: 0 });

    expect(relaxed).toEqual([
      { x: 1, y: 1 },
      { x: 9, y: 9 },
    ]);
    expect(relaxed[0]).not.toBe(input[0]);
  });

  it('keeps Lloyd centroids inside their cells', () => {
    const diagram = voronoiDiagram([
      { x: 2, y: 2 },
      { x: 8, y: 3 },
      { x: 4, y: 8 },
      { x: 11, y: 5 },
    ], bounds);

    for (const cell of diagram.cells) {
      if (cell.polygon.length >= 3 && polygonArea(cell.polygon) > 1e-8) {
        expect(pointInPolygon(cell.centroid, cell.polygon)).toBe(true);
      }
    }
  });

  it('throws for invalid bounds and invalid Lloyd iterations', () => {
    expect(() => voronoiDiagram([{ x: 1, y: 1 }], { x: 0, y: 0, width: 0, height: 10 })).toThrow(
      /bounds/,
    );
    expect(() => lloydRelaxation([{ x: 1, y: 1 }], bounds, { iterations: -1 })).toThrow(/iterations/);
    expect(() => lloydRelaxation([{ x: 1, y: 1 }], bounds, { iterations: Number.POSITIVE_INFINITY })).toThrow(
      /iterations/,
    );
  });
});
