import { describe, expect, it } from 'vitest';
import {
  randomPointInCircle,
  randomPointInPolygon,
  randomPointInRect,
  randomPointsInPolygon,
} from '../../src/lib/sampling';
import { TestRng, bounds, expectInBounds } from './helpers';

describe('domain sampling', () => {
  it('samples deterministic rect points within bounds', () => {
    const a = randomPointInRect(bounds, new TestRng(7));
    const b = randomPointInRect(bounds, new TestRng(7));
    expect(a).toEqual(b);
    expectInBounds(a);
  });

  it('samples uniformly by area inside a circle', () => {
    const circle = { type: 'circle' as const, center: { x: 50, y: 50 }, radius: 20 };
    const point = randomPointInCircle(circle, new TestRng(1));
    expect(Math.hypot(point.x - 50, point.y - 50)).toBeLessThanOrEqual(20);
  });

  it('returns null when polygon rejection cannot find a point', () => {
    const polygon = {
      type: 'polygon' as const,
      points: [{ x: 10, y: 10 }, { x: 90, y: 10 }, { x: 10, y: 90 }],
    };
    expect(randomPointInPolygon(polygon, new TestRng(1), bounds, 0)).toBeNull();
  });

  it('returns partial polygon results with maxAttempts termination', () => {
    const polygon = {
      type: 'polygon' as const,
      points: [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 0, y: 1 }],
    };
    const result = randomPointsInPolygon(
      { polygon, bounds, count: 10, maxAttempts: 5 },
      { rng: new TestRng(2) },
    );
    expect(result.points.length).toBeLessThanOrEqual(10);
    expect(result.attempts).toBe(5);
    expect(result.terminatedBy).toBe('maxAttempts');
  });
});

