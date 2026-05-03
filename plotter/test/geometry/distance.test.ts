import { describe, expect, it } from 'vitest';
import {
  closestPointOnSegment,
  closestPointOnSegmentXY,
  distPointToPoint,
  distPointToPointXY,
  distPointToSegment,
  distPointToSegmentSq,
  distPointToSegmentSqXY,
  distPointToSegmentXY,
  distSegmentToSegment,
  distSegmentToSegmentXY,
  segmentsIntersect,
  segmentsIntersectXY,
  segmentsProperlyIntersect,
  segmentsProperlyIntersectXY,
} from '../../src/lib/geometry';

describe('geometry distances and intersections', () => {
  it('computes point distances and closest points', () => {
    expect(distPointToPointXY(0, 0, 3, 4)).toBeCloseTo(5);
    expect(distPointToPoint({ x: 0, y: 0 }, { x: 3, y: 4 })).toBeCloseTo(5);
    expect(closestPointOnSegmentXY(7, 4, 0, 0, 10, 0)).toEqual({ x: 7, y: 0 });
    expect(closestPointOnSegmentXY(12, 0, 0, 0, 10, 0)).toEqual({ x: 10, y: 0 });
  });

  it('handles point-to-segment distance and degenerate segments', () => {
    expect(distPointToSegmentXY(5, 5, 0, 0, 10, 0)).toBeCloseTo(5);
    expect(distPointToSegmentXY(15, 0, 0, 0, 10, 0)).toBeCloseTo(5);
    expect(distPointToSegmentXY(3, 4, 0, 0, 0, 0)).toBeCloseTo(5);
    expect(distPointToSegmentSqXY(3, 4, 0, 0, 0, 0)).toBeCloseTo(25);
  });

  it('distinguishes inclusive and strict segment intersections', () => {
    expect(segmentsIntersectXY(0, 0, 10, 10, 0, 10, 10, 0)).toBe(true);
    expect(segmentsProperlyIntersectXY(0, 0, 10, 10, 0, 10, 10, 0)).toBe(true);

    expect(segmentsIntersectXY(0, 0, 10, 0, 10, 0, 20, 0)).toBe(true);
    expect(segmentsProperlyIntersectXY(0, 0, 10, 0, 10, 0, 20, 0)).toBe(false);

    expect(segmentsIntersectXY(0, 0, 10, 0, 5, 0, 15, 0)).toBe(true);
    expect(segmentsProperlyIntersectXY(0, 0, 10, 0, 5, 0, 15, 0)).toBe(false);
  });

  it('computes segment-to-segment distance', () => {
    expect(distSegmentToSegmentXY(0, 0, 10, 0, 5, -5, 5, 5)).toBeCloseTo(0);
    expect(distSegmentToSegmentXY(0, 0, 10, 0, 0, 5, 10, 5)).toBeCloseTo(5);
    expect(distSegmentToSegmentXY(0, 0, 0, 0, 3, 4, 3, 4)).toBeCloseTo(5);
  });

  it('object wrappers match XY primary helpers', () => {
    const point = { x: 3, y: 4 };
    const segment = { a: { x: 0, y: 0 }, b: { x: 10, y: 0 } };
    const other = { a: { x: 5, y: -5 }, b: { x: 5, y: 5 } };

    expect(closestPointOnSegment(point, segment)).toEqual(closestPointOnSegmentXY(3, 4, 0, 0, 10, 0));
    expect(distPointToSegment(point, segment)).toBe(distPointToSegmentXY(3, 4, 0, 0, 10, 0));
    expect(distPointToSegmentSq(point, segment)).toBe(distPointToSegmentSqXY(3, 4, 0, 0, 10, 0));
    expect(segmentsIntersect(segment, other)).toBe(segmentsIntersectXY(0, 0, 10, 0, 5, -5, 5, 5));
    expect(segmentsProperlyIntersect(segment, other)).toBe(
      segmentsProperlyIntersectXY(0, 0, 10, 0, 5, -5, 5, 5),
    );
    expect(distSegmentToSegment(segment, other)).toBe(distSegmentToSegmentXY(0, 0, 10, 0, 5, -5, 5, 5));
  });
});
