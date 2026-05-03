import { describe, expect, it } from 'vitest';
import {
  tupleFromVec2,
  tuplePointInPolygon,
  tuplePolygonArea,
  tuplePolygonCentroid,
  tupleSignedPolygonArea,
  vec2FromTuple,
} from '../../src/lib/geometry';

describe('geometry tuple helpers', () => {
  const square = [
    [0, 0],
    [10, 0],
    [10, 10],
    [0, 10],
  ] as const;

  it('converts between tuple and object points', () => {
    expect(vec2FromTuple([3, 4])).toEqual({ x: 3, y: 4 });
    const tuple = tupleFromVec2({ x: 3, y: 4 });
    tuple[0] = 5;
    expect(tuple).toEqual([5, 4]);
  });

  it('matches object polygon helper semantics', () => {
    expect(tupleSignedPolygonArea(square)).toBeCloseTo(100);
    expect(tupleSignedPolygonArea([...square].reverse())).toBeCloseTo(-100);
    expect(tuplePolygonArea([...square].reverse())).toBeCloseTo(100);
    expect(tuplePolygonCentroid(square)).toEqual([5, 5]);
    expect(tuplePointInPolygon([5, 5], square)).toBe(true);
    expect(tuplePointInPolygon([15, 5], square)).toBe(false);
  });
});
