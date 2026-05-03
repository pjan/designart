import { describe, expect, it } from 'vitest';
import { phyllotaxisPoints } from '../../src/lib/sampling';
import { bounds, expectInBounds } from './helpers';

describe('phyllotaxisPoints', () => {
  it('creates deterministic sunflower points within bounds', () => {
    const a = phyllotaxisPoints({ bounds, count: 12 });
    const b = phyllotaxisPoints({ bounds, count: 12 });
    expect(a).toEqual(b);
    expect(a).toHaveLength(12);
    a.forEach(expectInBounds);
  });

  it('supports explicit center, radius, start index, and angle offset', () => {
    const points = phyllotaxisPoints({
      bounds,
      count: 5,
      center: { x: 30, y: 30 },
      radius: 20,
      startIndex: 3,
      angleOffset: 0.5,
    });
    expect(points).toHaveLength(5);
    points.forEach(expectInBounds);
  });
});

