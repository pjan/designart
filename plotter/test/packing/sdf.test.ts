import { describe, expect, it } from 'vitest';
import { packCirclesInCircle, sdfBubblePacking } from '../../src/lib/packing';
import { sdfCircle } from '../../src/lib/geometry';
import { runtime } from './helpers.ts';

describe('packing SDF and circle domains', () => {
  it('packs inside a circle container deterministically', () => {
    const container = { type: 'circle' as const, center: { x: 50, y: 50 }, radius: 45 };
    const result = packCirclesInCircle(container, {
      count: 12,
      minRadius: 3,
      maxRadius: 10,
      spacing: 1,
      maxAttempts: 1200,
    }, runtime(20));

    expect(result.terminatedBy).toBe('count');
    for (const circle of result.items) {
      expect(Math.hypot(circle.x - 50, circle.y - 50) + circle.radius + 1).toBeLessThanOrEqual(45 + 1e-6);
    }
  });

  it('packs bubbles in a negative-inside SDF and rejects non-finite samples', () => {
    let calls = 0;
    const sdf = (x: number, y: number) => {
      calls++;
      if (calls === 1) return Number.NaN;
      return sdfCircle({ type: 'circle', center: { x: 60, y: 60 }, radius: 50 })(x, y);
    };
    const result = sdfBubblePacking(sdf, { x: 0, y: 0, width: 120, height: 120 }, {
      count: 8,
      minRadius: 4,
      maxRadius: 12,
      maxAttempts: 1000,
    }, runtime(21));

    expect(result.rejected).toBeGreaterThan(0);
    for (const circle of result.items) {
      expect(sdfCircle({ type: 'circle', center: { x: 60, y: 60 }, radius: 50 })(circle.x, circle.y) + circle.radius)
        .toBeLessThanOrEqual(1e-6);
    }
  });
});
