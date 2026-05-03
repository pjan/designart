import { describe, expect, it } from 'vitest';
import { closePath, isClosedPath, polylineToSegments } from '../../src/lib/paths';

describe('isClosedPath', () => {
  it('returns false for empty path', () => {
    expect(isClosedPath([])).toBe(false);
  });

  it('returns false for single point', () => {
    expect(isClosedPath([{ x: 0, y: 0 }])).toBe(false);
  });

  it('returns true when first and last points are identical', () => {
    const path = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 0 }];
    expect(isClosedPath(path)).toBe(true);
  });

  it('returns false when first and last points differ', () => {
    const path = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }];
    expect(isClosedPath(path)).toBe(false);
  });

  it('respects custom epsilon', () => {
    const path = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0.05, y: 0 }];
    expect(isClosedPath(path, 0.01)).toBe(false);
    expect(isClosedPath(path, 0.1)).toBe(true);
  });
});

describe('closePath', () => {
  it('returns empty for empty input', () => {
    expect(closePath([])).toEqual([]);
  });

  it('returns single point unchanged', () => {
    expect(closePath([{ x: 1, y: 2 }])).toEqual([{ x: 1, y: 2 }]);
  });

  it('virtual closure removes duplicate endpoint', () => {
    const path = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 0 }];
    const result = closePath(path);
    expect(result.length).toBe(2);
    expect(result[0]!.x).toBeCloseTo(0);
    expect(result[1]!.x).toBeCloseTo(1);
  });

  it('virtual closure keeps open path as-is', () => {
    const path = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }];
    const result = closePath(path);
    expect(result.length).toBe(3);
  });

  it('duplicateEndpoint adds first point to end', () => {
    const path = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }];
    const result = closePath(path, { duplicateEndpoint: true });
    expect(result.length).toBe(4);
    expect(result[result.length - 1]!.x).toBeCloseTo(0);
    expect(result[result.length - 1]!.y).toBeCloseTo(0);
  });

  it('duplicateEndpoint keeps already-closed path unchanged', () => {
    const path = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 0 }];
    const result = closePath(path, { duplicateEndpoint: true });
    expect(result.length).toBe(3);
    expect(result[result.length - 1]!.x).toBeCloseTo(0);
  });
});

describe('polylineToSegments', () => {
  it('returns empty for single point', () => {
    expect(polylineToSegments([{ x: 0, y: 0 }])).toEqual([]);
  });

  it('returns segments for open path', () => {
    const path = [{ x: 0, y: 0 }, { x: 3, y: 0 }, { x: 3, y: 4 }];
    const segments = polylineToSegments(path);
    expect(segments.length).toBe(2);
    expect(segments[0]!.length).toBeCloseTo(3);
    expect(segments[1]!.length).toBeCloseTo(4);
    expect(segments[0]!.startIndex).toBe(0);
    expect(segments[0]!.endIndex).toBe(1);
  });

  it('returns closing segment for closed path', () => {
    const path = [{ x: 0, y: 0 }, { x: 3, y: 0 }, { x: 3, y: 4 }];
    const segments = polylineToSegments(path, { closed: true });
    expect(segments.length).toBe(3); // includes closing segment
    expect(segments[2]!.startIndex).toBe(2);
    expect(segments[2]!.endIndex).toBe(0);
  });
});
