import { describe, expect, it } from 'vitest';
import { subdivideChaikin } from '../../src/lib/paths';

describe('subdivideChaikin', () => {
  it('returns empty for empty input', () => {
    expect(subdivideChaikin([])).toEqual([]);
  });

  it('returns single point unchanged', () => {
    expect(subdivideChaikin([{ x: 1, y: 2 }])).toEqual([{ x: 1, y: 2 }]);
  });

  it('doubles point count (minus endpoints) per iteration', () => {
    const path = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 2, y: 1 },
      { x: 3, y: 0 },
    ];
    // 4 points → 3 segments → 6 new interior + 2 endpoints = 8
    const result1 = subdivideChaikin(path, { iterations: 1 });
    expect(result1.length).toBe(8); // 2 endpoints + 3 segments * 2 new points each

    // Second iteration: 8 points → 7 segments → 14 new + 2 endpoints = 16
    const result2 = subdivideChaikin(path, { iterations: 2 });
    expect(result2.length).toBe(16);
  });

  it('preserves first and last points', () => {
    const path = [
      { x: 0, y: 0 },
      { x: 5, y: 10 },
      { x: 10, y: 0 },
    ];
    const result = subdivideChaikin(path, { iterations: 3 });
    expect(result[0]!.x).toBeCloseTo(0);
    expect(result[0]!.y).toBeCloseTo(0);
    expect(result[result.length - 1]!.x).toBeCloseTo(10);
    expect(result[result.length - 1]!.y).toBeCloseTo(0);
  });

  it('defaults to 1 iteration', () => {
    const path = [
      { x: 0, y: 0 },
      { x: 1, y: 1 },
      { x: 2, y: 0 },
    ];
    const result = subdivideChaikin(path);
    expect(result.length).toBe(6); // 2 + 2*2
  });

  it('with 2 points produces Q/3Q subdivision points', () => {
    const path = [{ x: 0, y: 0 }, { x: 4, y: 0 }];
    const result = subdivideChaikin(path, { iterations: 1 });
    expect(result.length).toBe(4); // original 2 endpoints + 2 new
    expect(result[1]!.x).toBeCloseTo(1); // 0.25 * 4
    expect(result[2]!.x).toBeCloseTo(3); // 0.75 * 4
  });
});
