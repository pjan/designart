import { describe, expect, it } from 'vitest';
import { concatenatePolylines, mergeNearbyPolylines } from '../../src/lib/paths';

describe('concatenatePolylines', () => {
  it('returns empty for empty input', () => {
    expect(concatenatePolylines([])).toEqual([]);
  });

  it('joins two polylines head-to-tail', () => {
    const a = [{ x: 0, y: 0 }, { x: 1, y: 0 }];
    const b = [{ x: 1, y: 0 }, { x: 2, y: 0 }];
    const result = concatenatePolylines([a, b]);
    expect(result.length).toBe(4); // default keeps duplicates
  });

  it('drops duplicate junction point when policy is drop', () => {
    const a = [{ x: 0, y: 0 }, { x: 1, y: 0 }];
    const b = [{ x: 1, y: 0 }, { x: 2, y: 0 }];
    const result = concatenatePolylines([a, b], { duplicatePointPolicy: 'drop' });
    expect(result.length).toBe(3);
    expect(result[0]!.x).toBeCloseTo(0);
    expect(result[1]!.x).toBeCloseTo(1);
    expect(result[2]!.x).toBeCloseTo(2);
  });

  it('handles empty polylines in the list', () => {
    const a = [{ x: 0, y: 0 }];
    const result = concatenatePolylines([[], a, []]);
    expect(result.length).toBe(1);
  });

  it('handles three polylines', () => {
    const a = [{ x: 0, y: 0 }, { x: 1, y: 0 }];
    const b = [{ x: 1, y: 0 }, { x: 2, y: 0 }];
    const c = [{ x: 2, y: 0 }, { x: 3, y: 0 }];
    const result = concatenatePolylines([a, b, c], { duplicatePointPolicy: 'drop' });
    expect(result.length).toBe(4);
  });
});

describe('mergeNearbyPolylines', () => {
  it('returns empty for empty input', () => {
    expect(mergeNearbyPolylines([], { threshold: 1 })).toEqual([]);
  });

  it('joins head-to-tail within threshold', () => {
    const a = [{ x: 0, y: 0 }, { x: 1, y: 0 }];
    const b = [{ x: 1.05, y: 0 }, { x: 2, y: 0 }];
    const result = mergeNearbyPolylines([a, b], { threshold: 0.1 });
    expect(result.length).toBe(1);
    expect(result[0]!.length).toBe(3); // merged, junction point dropped
  });

  it('does not join beyond threshold', () => {
    const a = [{ x: 0, y: 0 }, { x: 1, y: 0 }];
    const b = [{ x: 5, y: 0 }, { x: 6, y: 0 }];
    const result = mergeNearbyPolylines([a, b], { threshold: 0.1 });
    expect(result.length).toBe(2);
  });

  it('joins reversed candidates with allowReverse', () => {
    const a = [{ x: 0, y: 0 }, { x: 1, y: 0 }];
    // b goes the wrong way: its end is near a's end
    const b = [{ x: 2, y: 0 }, { x: 1.05, y: 0 }];
    const result = mergeNearbyPolylines([a, b], {
      threshold: 0.1,
      direction: 'allowReverse',
    });
    expect(result.length).toBe(1);
    expect(result[0]!.length).toBe(3);
    // The merged line should go from 0 to ~2
    expect(result[0]![0]!.x).toBeCloseTo(0);
    expect(result[0]![result[0]!.length - 1]!.x).toBeCloseTo(2);
  });

  it('does not reverse when direction is preserve', () => {
    const a = [{ x: 0, y: 0 }, { x: 1, y: 0 }];
    const b = [{ x: 2, y: 0 }, { x: 1.05, y: 0 }];
    const result = mergeNearbyPolylines([a, b], {
      threshold: 0.1,
      direction: 'preserve',
    });
    expect(result.length).toBe(2); // can't merge without reversal
  });

  it('keeps single-point polylines as-is', () => {
    const a = [{ x: 0, y: 0 }];
    const b = [{ x: 0, y: 0 }, { x: 1, y: 0 }];
    const result = mergeNearbyPolylines([a, b], { threshold: 0.1 });
    expect(result.length).toBe(2);
  });

  it('handles tail-to-head merge', () => {
    // b's end is near a's start
    const a = [{ x: 1, y: 0 }, { x: 2, y: 0 }];
    const b = [{ x: -1, y: 0 }, { x: 1.05, y: 0 }];
    const result = mergeNearbyPolylines([a, b], { threshold: 0.1 });
    expect(result.length).toBe(1);
  });
});
