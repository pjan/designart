import { describe, expect, it } from 'vitest';
import { pointInPolygon, type Polygon } from '../../src/lib/geometry';
import { packCirclesInPolygon } from '../../src/lib/packing';
import { runtime } from './helpers.ts';

describe('packing polygon domain', () => {
  const polygon: Polygon = {
    type: 'polygon',
    points: [
      { x: 0, y: 0 },
      { x: 120, y: 0 },
      { x: 100, y: 80 },
      { x: 20, y: 100 },
    ],
  };

  it('packs fixed-radius circles inside polygon with spacing boundary checks', () => {
    const result = packCirclesInPolygon(polygon, {
      count: 8,
      minRadius: 5,
      maxRadius: 12,
      spacing: 2,
      radiusSampler: 'uniform',
      boundaryCheckPoints: 20,
      maxAttempts: 2000,
    }, runtime(30));

    expect(result.items.length).toBeGreaterThan(0);
    for (const circle of result.items) {
      expect(pointInPolygon(circle, polygon.points)).toBe(true);
      for (let k = 0; k < 20; k++) {
        const angle = (k * Math.PI * 2) / 20;
        expect(pointInPolygon({
          x: circle.x + Math.cos(angle) * (circle.radius + 2),
          y: circle.y + Math.sin(angle) * (circle.radius + 2),
        }, polygon.points)).toBe(true);
      }
    }
  });

  it('accepts clockwise and counterclockwise polygon winding', () => {
    const ccw = packCirclesInPolygon(polygon, {
      count: 3,
      minRadius: 4,
      maxRadius: 8,
      maxAttempts: 500,
    }, runtime(31));
    const cw = packCirclesInPolygon({ ...polygon, points: [...polygon.points].reverse() }, {
      count: 3,
      minRadius: 4,
      maxRadius: 8,
      maxAttempts: 500,
    }, runtime(31));

    expect(ccw.items.length).toBeGreaterThan(0);
    expect(cw.items.length).toBeGreaterThan(0);
  });

  it('validates polygon and boundaryCheckPoints', () => {
    expect(() => packCirclesInPolygon({ type: 'polygon', points: [{ x: 0, y: 0 }, { x: 1, y: 1 }] }, {
      count: 1,
      minRadius: 1,
      maxRadius: 2,
    }, runtime())).toThrow();
    expect(() => packCirclesInPolygon(polygon, {
      count: 1,
      minRadius: 1,
      maxRadius: 2,
      boundaryCheckPoints: Number.NaN,
    }, runtime())).toThrow();
    expect(() => packCirclesInPolygon(polygon, {
      count: 1,
      minRadius: 1,
      maxRadius: 2,
      boundaryCheckPoints: 2,
    }, runtime())).toThrow();
  });
});
