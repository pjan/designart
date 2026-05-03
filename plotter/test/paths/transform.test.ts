import { describe, expect, it } from 'vitest';
import { interpolatePaths, normalizeOrientation, reversePath, windingDirection } from '../../src/lib/paths';

describe('path transforms', () => {
  const square = [{ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 2, y: 2 }, { x: 0, y: 2 }];

  it('reverses paths without reusing point objects', () => {
    const reversed = reversePath(square);
    expect(reversed[0]).toEqual(square[3]);
    expect(reversed[0]).not.toBe(square[3]);
  });

  it('normalizes orientation', () => {
    expect(windingDirection(normalizeOrientation(square, 'cw'))).toBe('cw');
    expect(windingDirection(normalizeOrientation(square, 'ccw'))).toBe('ccw');
  });

  it('interpolates equal-length paths and throws on mismatch', () => {
    expect(interpolatePaths([{ x: 0, y: 0 }], [{ x: 2, y: 4 }], 0.5)).toEqual([{ x: 1, y: 2 }]);
    expect(() => interpolatePaths([{ x: 0, y: 0 }], [], 0.5)).toThrow(/equal point counts/i);
  });
});

