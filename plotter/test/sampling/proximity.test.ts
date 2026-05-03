import { describe, expect, it } from 'vitest';
import { PointProximityHash } from '../../src/lib/sampling';

describe('PointProximityHash', () => {
  it('detects nearby points exactly', () => {
    const hash = new PointProximityHash(10, 100, 100);
    hash.insertPoint({ x: 20, y: 20 });
    expect(hash.hasNearPoint(25, 20, 5)).toBe(true);
    expect(hash.hasNearPoint(26, 20, 5)).toBe(false);
  });

  it('queries and clears exact points', () => {
    const hash = new PointProximityHash(10, 100, 100);
    hash.insertPoints([{ x: 10, y: 10 }, { x: 50, y: 50 }]);
    expect(hash.queryPoints(10, 10, 1)).toHaveLength(1);
    hash.clear();
    expect(hash.queryPoints(10, 10, 100)).toHaveLength(0);
  });
});

