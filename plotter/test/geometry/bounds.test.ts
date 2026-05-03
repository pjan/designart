import { describe, expect, it } from 'vitest';
import {
  aabbForEllipse,
  aabbForPolygon,
  aabbForSegment,
  aabbIntersects,
  aabbToRect,
  expandAABB,
  normalizeAABB,
  rectToAABB,
  unionAABB,
} from '../../src/lib/geometry';

describe('geometry bounds', () => {
  it('normalizes inverted bounds without clamping', () => {
    expect(normalizeAABB({ minX: 10, minY: 20, maxX: -5, maxY: -2 })).toEqual({
      minX: -5,
      minY: -2,
      maxX: 10,
      maxY: 20,
    });
  });

  it('converts between rect and AABB', () => {
    const aabb = rectToAABB({ x: 10, y: 20, width: 30, height: 40 });
    expect(aabb).toEqual({ minX: 10, minY: 20, maxX: 40, maxY: 60 });
    expect(aabbToRect(aabb)).toEqual({ x: 10, y: 20, width: 30, height: 40 });
  });

  it('constructs segment AABBs with padding', () => {
    expect(aabbForSegment(10, 20, 0, 5, 2)).toEqual({
      minX: -2,
      minY: 3,
      maxX: 12,
      maxY: 22,
    });
  });

  it('unions, expands, and intersects bounds immutably', () => {
    const a = { minX: 0, minY: 0, maxX: 10, maxY: 10 };
    expect(expandAABB(a, 2)).toEqual({ minX: -2, minY: -2, maxX: 12, maxY: 12 });
    expect(a).toEqual({ minX: 0, minY: 0, maxX: 10, maxY: 10 });
    expect(unionAABB(a, { minX: 8, minY: -5, maxX: 20, maxY: 5 })).toEqual({
      minX: 0,
      minY: -5,
      maxX: 20,
      maxY: 10,
    });
    expect(aabbIntersects(a, { minX: 10, minY: 10, maxX: 12, maxY: 12 })).toBe(true);
  });

  it('bounds rotated non-circular ellipses using closed-form extrema', () => {
    const angle = Math.PI / 4;
    const aabb = aabbForEllipse({
      type: 'ellipse',
      center: { x: 10, y: 20 },
      rx: 80,
      ry: 40,
      rotation: angle,
    });
    const expectedHalf = Math.sqrt((80 * Math.cos(angle)) ** 2 + (40 * Math.sin(angle)) ** 2);
    expect(aabb.minX).toBeCloseTo(10 - expectedHalf, 8);
    expect(aabb.maxY).toBeCloseTo(20 + expectedHalf, 8);
  });

  it('expands polygon AABB by corner radius', () => {
    expect(aabbForPolygon({
      type: 'polygon',
      points: [{ x: 0, y: 0 }, { x: 20, y: 0 }, { x: 20, y: 10 }],
      cornerRadius: 3,
    })).toEqual({ minX: -3, minY: -3, maxX: 23, maxY: 13 });
  });
});
