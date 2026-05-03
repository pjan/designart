import { describe, expect, it } from 'vitest';
import {
  boundsOfPolyline,
  buildArcLengthTable,
  centroidOfPolyline,
  containsPoint,
  polylineLength,
  signedArea,
  windingDirection,
} from '../../src/lib/paths';
import { line } from './helpers';

describe('path metrics', () => {
  it('measures open and closed polyline length', () => {
    expect(polylineLength([])).toBe(0);
    expect(polylineLength([{ x: 1, y: 2 }])).toBe(0);
    expect(polylineLength(line)).toBe(7);
    expect(polylineLength(line, { closed: true })).toBe(12);
  });

  it('builds cumulative arc-length tables with zero-length segments retained', () => {
    const table = buildArcLengthTable([{ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 2 }]);
    expect(table.segmentLengths).toEqual([0, 2]);
    expect(table.cumulative).toEqual([0, 0, 2]);
    expect(table.totalLength).toBe(2);
  });

  it('computes bounds and arithmetic centroid', () => {
    expect(boundsOfPolyline(line)).toEqual({ minX: 0, minY: 0, maxX: 3, maxY: 4 });
    expect(centroidOfPolyline(line)).toEqual({ x: 2, y: 4 / 3 });
  });

  it('computes signed area and winding direction', () => {
    const square = [{ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 2, y: 2 }, { x: 0, y: 2 }];
    expect(signedArea(square)).toBe(4);
    expect(windingDirection(square)).toBe('ccw');
    expect(windingDirection([...square].reverse())).toBe('cw');
    expect(windingDirection([{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }])).toBe('degenerate');
  });

  it('classifies point containment with winding-number semantics', () => {
    const square = [{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 4 }, { x: 0, y: 4 }];
    expect(containsPoint(square, { x: 2, y: 2 })).toBe(true);
    expect(containsPoint(square, { x: 5, y: 2 })).toBe(false);
  });
});

