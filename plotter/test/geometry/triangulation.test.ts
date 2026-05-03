import { describe, expect, it } from 'vitest';
import {
  delaunayTriangulate,
  polygonSet,
  polygonSetArea,
  triangleMeshArea,
  triangleMeshBounds,
  triangleMeshTriangles,
  triangulatePolygon,
  triangulatePolygonRegion,
  triangulatePolygonRing,
  triangulatePolygonSet,
  type PolygonRegion,
  type PolygonRing,
  type Vec2,
} from '../../src/lib/geometry';

const square = ring([
  [0, 0],
  [10, 0],
  [10, 10],
  [0, 10],
]);

describe('geometry triangulation helpers', () => {
  it('resolves mesh triangles to cloned point triplets', () => {
    const mesh = {
      vertices: square,
      triangles: [0, 1, 2, 0, 2, 3],
    };

    const triangles = triangleMeshTriangles(mesh);

    expect(triangles).toHaveLength(2);
    expect(triangles[0]).toEqual([square[0], square[1], square[2]]);
    expect(triangles[0]?.[0]).not.toBe(square[0]);
  });

  it('computes mesh area and bounds', () => {
    const mesh = triangulatePolygonRing(square);

    expect(triangleMeshArea(mesh)).toBeCloseTo(100);
    expect(triangleMeshBounds(mesh)).toEqual({ minX: 0, minY: 0, maxX: 10, maxY: 10 });
    expect(triangleMeshBounds({ vertices: [], triangles: [] })).toEqual({ minX: 0, minY: 0, maxX: 0, maxY: 0 });
  });

  it('triangulates explicitly closed and reversed polygon rings without mutating input', () => {
    const closed = ring([
      [0, 0],
      [0, 10],
      [10, 10],
      [10, 0],
      [0, 0],
    ]);

    const mesh = triangulatePolygonRing(closed);

    expect(mesh.triangles).toHaveLength(6);
    expect(triangleMeshArea(mesh)).toBeCloseTo(100);
    expect(closed).toHaveLength(5);
    expect(mesh.vertices[0]).not.toBe(closed[0]);
    for (const triangle of triangleMeshTriangles(mesh)) {
      expect(signedTriangleArea(...triangle)).toBeGreaterThan(0);
    }
  });

  it('drops degenerate polygon rings and rejects non-finite coordinates', () => {
    expect(triangulatePolygonRing([])).toEqual({ vertices: [], triangles: [] });
    expect(triangulatePolygonRing(ring([[0, 0], [1, 0], [0, 0]]))).toEqual({ vertices: [], triangles: [] });
    expect(() => triangulatePolygonRing([{ x: 0, y: 0 }, { x: Number.NaN, y: 1 }, { x: 1, y: 0 }])).toThrow(/finite/i);
  });

  it('triangulates concave polygons with matching area', () => {
    const notch = ring([
      [0, 0],
      [10, 0],
      [10, 10],
      [5, 6],
      [0, 10],
    ]);

    const mesh = triangulatePolygonRing(notch);

    expect(mesh.triangles.length).toBeGreaterThan(0);
    expect(triangleMeshArea(mesh)).toBeCloseTo(80);
  });

  it('triangulates polygon regions with holes', () => {
    const region: PolygonRegion = {
      outer: square,
      holes: [ring([
        [3, 3],
        [7, 3],
        [7, 7],
        [3, 7],
      ])],
    };

    const mesh = triangulatePolygonRegion(region);

    expect(mesh.triangles.length).toBeGreaterThan(0);
    expect(triangleMeshArea(mesh)).toBeCloseTo(84);
  });

  it('filters single-point holes before Earcut can treat them as Steiner points', () => {
    const withSinglePointHole: PolygonRegion = {
      outer: square,
      holes: [[{ x: 5, y: 5 }]],
    };

    const mesh = triangulatePolygonRegion(withSinglePointHole);

    expect(triangleMeshArea(mesh)).toBeCloseTo(100);
    expect(mesh.vertices.some((point) => point.x === 5 && point.y === 5)).toBe(false);
  });

  it('compacts collinear polygon vertices that are not referenced by triangles', () => {
    const withCollinearPoint = ring([
      [0, 0],
      [5, 0],
      [10, 0],
      [10, 10],
      [0, 10],
    ]);

    const mesh = triangulatePolygonRing(withCollinearPoint);

    expect(mesh.vertices).toHaveLength(4);
    expect(mesh.vertices.some((point) => point.x === 5 && point.y === 0)).toBe(false);
    expect(triangleMeshArea(mesh)).toBeCloseTo(100);
  });

  it('triangulates polygon sets with valid index offsets', () => {
    const set = polygonSet([
      { outer: square },
      { outer: ring([[20, 0], [30, 0], [30, 10], [20, 10]]) },
    ]);

    const mesh = triangulatePolygonSet(set);

    expect(mesh.vertices).toHaveLength(8);
    expect(mesh.triangles).toHaveLength(12);
    expect(Math.max(...mesh.triangles)).toBeLessThan(mesh.vertices.length);
    expect(triangleMeshArea(mesh)).toBeCloseTo(polygonSetArea(set));
    expect(triangulatePolygon(set)).toEqual(mesh);
  });
});

describe('geometry Delaunay triangulation', () => {
  it('triangulates a square point set with topology arrays', () => {
    const result = delaunayTriangulate(square);

    expect(result.vertices).toHaveLength(4);
    expect(result.triangles).toHaveLength(6);
    expect(result.halfedges).toHaveLength(result.triangles.length);
    expect(result.hull.length).toBeGreaterThanOrEqual(3);
    expect(result.sourceIndices).toEqual([0, 1, 2, 3]);
    for (let i = 0; i < result.halfedges.length; i++) {
      const twin = result.halfedges[i];
      if (twin === undefined) continue;
      if (twin >= 0) expect(result.halfedges[twin]).toBe(i);
    }
    for (const triangle of triangleMeshTriangles(result)) {
      expect(signedTriangleArea(...triangle)).toBeGreaterThan(0);
    }
  });

  it('deduplicates Delaunay points and preserves first source indices', () => {
    const points = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 10 },
      { x: 0, y: 10 },
      { x: 10, y: 0 },
      { x: 10 + 1e-12, y: 10 },
    ];

    const result = delaunayTriangulate(points, { epsilon: 1e-9 });

    expect(result.vertices).toHaveLength(4);
    expect(result.sourceIndices).toEqual([0, 1, 2, 3]);
    expect(Math.max(...result.triangles)).toBeLessThan(result.vertices.length);
  });

  it('handles zero, one, and two unique Delaunay points deterministically', () => {
    expect(delaunayTriangulate([])).toEqual({
      vertices: [],
      triangles: [],
      halfedges: [],
      hull: [],
      sourceIndices: [],
    });
    expect(delaunayTriangulate([{ x: 1, y: 2 }])).toEqual({
      vertices: [{ x: 1, y: 2 }],
      triangles: [],
      halfedges: [],
      hull: [0],
      sourceIndices: [0],
    });
    expect(delaunayTriangulate([{ x: 1, y: 2 }, { x: 3, y: 4 }])).toEqual({
      vertices: [{ x: 1, y: 2 }, { x: 3, y: 4 }],
      triangles: [],
      halfedges: [],
      hull: [0, 1],
      sourceIndices: [0, 1],
    });
  });

  it('handles collinear Delaunay points without positive-area triangles', () => {
    const result = delaunayTriangulate(ring([[0, 0], [5, 0], [10, 0]]));

    expect(result.vertices).toHaveLength(3);
    expect(triangleMeshArea(result)).toBe(0);
  });

  it('rejects non-finite Delaunay coordinates', () => {
    expect(() => delaunayTriangulate([{ x: 0, y: 0 }, { x: Infinity, y: 1 }, { x: 1, y: 0 }])).toThrow(/finite/i);
  });
});

function ring(points: ReadonlyArray<readonly [number, number]>): PolygonRing {
  return points.map(([x, y]) => ({ x, y }));
}

function signedTriangleArea(a: Vec2, b: Vec2, c: Vec2): number {
  return ((b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y)) / 2;
}
