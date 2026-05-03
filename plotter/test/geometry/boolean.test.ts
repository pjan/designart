import { describe, expect, it } from 'vitest';
import {
  clipPolygonToAABB,
  clipPolygonToPolygon,
  polygonBoolean,
  polygonDifference,
  polygonIntersection,
  polygonSet,
  polygonSetArea,
  polygonSetBounds,
  polygonSetContains,
  polygonSetFromPolygon,
  polygonSetFromRing,
  polygonSetIsEmpty,
  polygonSetToPolygons,
  polygonUnion,
  polygonXor,
  type PolygonRing,
} from '../../src/lib/geometry';

const square = ring([
  [0, 0],
  [10, 0],
  [10, 10],
  [0, 10],
]);

const overlapping = ring([
  [5, 0],
  [15, 0],
  [15, 10],
  [5, 10],
]);

describe('geometry polygon boolean helpers', () => {
  it('normalizes polygon sets without mutating input rings', () => {
    const closed = ring([
      [0, 0],
      [10, 0],
      [10, 0],
      [10, 10],
      [0, 10],
      [0, 0],
    ]);

    const set = polygonSetFromRing(closed);

    expect(set.regions).toHaveLength(1);
    expect(set.regions[0]?.outer).toHaveLength(4);
    expect(set.regions[0]?.outer[0]).toEqual({ x: 0, y: 0 });
    expect(set.regions[0]?.outer[0]).not.toBe(closed[0]);
    expect(closed).toHaveLength(6);
  });

  it('drops degenerate rings and reports empty sets', () => {
    expect(polygonSetIsEmpty(polygonSetFromRing([]))).toBe(true);
    expect(polygonSetIsEmpty(polygonSetFromRing(ring([[0, 0], [1, 0], [0, 0]])))).toBe(true);
    expect(polygonSetIsEmpty(polygonSet([{ outer: square }]))).toBe(false);
  });

  it('computes area, bounds, and containment for holes', () => {
    const withHole = polygonSet([{
      outer: square,
      holes: [ring([
        [3, 3],
        [7, 3],
        [7, 7],
        [3, 7],
      ])],
    }]);

    expect(polygonSetArea(withHole)).toBeCloseTo(84);
    expect(polygonSetBounds(withHole)).toEqual({ minX: 0, minY: 0, maxX: 10, maxY: 10 });
    expect(polygonSetContains(withHole, { x: 2, y: 2 })).toBe(true);
    expect(polygonSetContains(withHole, { x: 5, y: 5 })).toBe(false);
    expect(() => polygonSetToPolygons(withHole)).toThrow(/holes/i);
  });

  it('converts no-hole polygon sets back to simple polygons', () => {
    const set = polygonSetFromPolygon({ type: 'polygon', points: square });
    const polygons = polygonSetToPolygons(set);

    expect(polygons).toHaveLength(1);
    expect(polygons[0]?.type).toBe('polygon');
    expect(polygons[0]?.points).toEqual(set.regions[0]?.outer);
  });

  it('performs rectangle boolean operations with normalized polygon-set output', () => {
    const union = polygonUnion(square, overlapping);
    const intersection = polygonIntersection(square, overlapping);
    const difference = polygonDifference(square, overlapping);
    const xor = polygonXor(square, overlapping);

    expect(union.regions).toHaveLength(1);
    expect(polygonSetArea(union)).toBeCloseTo(150);
    expect(polygonSetArea(intersection)).toBeCloseTo(50);
    expect(polygonSetArea(difference)).toBeCloseTo(50);
    expect(polygonSetArea(xor)).toBeCloseTo(100);
    expect(polygonBoolean('intersection', square, overlapping)).toEqual(intersection);
  });

  it('handles disjoint and touching inputs by filled-area semantics', () => {
    const disjoint = ring([
      [20, 0],
      [30, 0],
      [30, 10],
      [20, 10],
    ]);
    const edgeTouching = ring([
      [10, 0],
      [20, 0],
      [20, 10],
      [10, 10],
    ]);
    const pointTouching = ring([
      [10, 10],
      [20, 10],
      [20, 20],
      [10, 20],
    ]);

    expect(polygonUnion(square, disjoint).regions).toHaveLength(2);
    expect(polygonIntersection(square, edgeTouching).regions).toHaveLength(0);
    expect(polygonIntersection(square, pointTouching).regions).toHaveLength(0);
    expect(polygonUnion(square, edgeTouching).regions).toHaveLength(1);
    expect(polygonSetArea(polygonUnion(square, edgeTouching))).toBeCloseTo(200);
  });

  it('creates holes from difference and fills matching holes with union', () => {
    const inner = ring([
      [3, 3],
      [7, 3],
      [7, 7],
      [3, 7],
    ]);
    const withHole = polygonDifference(square, inner);

    expect(withHole.regions).toHaveLength(1);
    expect(withHole.regions[0]?.holes).toHaveLength(1);
    expect(polygonSetContains(withHole, { x: 5, y: 5 })).toBe(false);
    expect(polygonSetArea(withHole)).toBeCloseTo(84);
    expect(polygonSetArea(polygonUnion(withHole, inner))).toBeCloseTo(100);
  });

  it('clips polygons to AABB and polygon subjects', () => {
    const clippedAabb = clipPolygonToAABB(square, { minX: 2, minY: 2, maxX: 8, maxY: 8 });
    const clippedPolygon = clipPolygonToPolygon(square, overlapping);

    expect(polygonSetArea(clippedAabb)).toBeCloseTo(36);
    expect(clippedAabb.regions[0]?.outer).toHaveLength(4);
    expect(polygonSetArea(clippedPolygon)).toBeCloseTo(50);
  });

  it('rejects non-finite coordinates', () => {
    expect(() => polygonSetFromRing([{ x: 0, y: 0 }, { x: Number.NaN, y: 1 }, { x: 1, y: 0 }])).toThrow(/finite/i);
  });
});

function ring(points: ReadonlyArray<readonly [number, number]>): PolygonRing {
  return points.map(([x, y]) => ({ x, y }));
}
