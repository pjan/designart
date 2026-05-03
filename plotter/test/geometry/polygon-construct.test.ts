import { describe, expect, it } from 'vitest';
import {
  isometricQuad,
  polygonArea,
  regularPolygon,
  starPolygon,
  steppedPolygon,
} from '../../src/lib/geometry';

describe('polygon construction helpers', () => {
  it('builds a regular polygon with the requested side count', () => {
    const points = regularPolygon({ center: { x: 0, y: 0 }, radius: 10, sides: 6 });
    expect(points).toHaveLength(6);
    for (const point of points) {
      expect(Math.hypot(point.x, point.y)).toBeCloseTo(10);
    }
  });

  it('builds alternating outer and inner star vertices', () => {
    const points = starPolygon({ center: { x: 0, y: 0 }, outerRadius: 10, innerRadius: 5, points: 5 });
    expect(points).toHaveLength(10);
    expect(Math.hypot(points[0]!.x, points[0]!.y)).toBeCloseTo(10);
    expect(Math.hypot(points[1]!.x, points[1]!.y)).toBeCloseTo(5);
  });

  it('creates an isometric quad with finite area', () => {
    const points = isometricQuad({ origin: { x: 0, y: 0 }, width: 10, height: 8, skewX: 3, skewY: 2 });
    expect(points).toHaveLength(4);
    expect(polygonArea(points)).toBeGreaterThan(0);
  });

  it('creates stepped polygons in each direction', () => {
    const right = steppedPolygon({
      origin: { x: 0, y: 0 },
      stepWidth: 10,
      stepHeight: 5,
      steps: 3,
      direction: 'right',
    });
    const up = steppedPolygon({
      origin: { x: 0, y: 0 },
      stepWidth: 10,
      stepHeight: 5,
      steps: 3,
      direction: 'up',
    });
    expect(right.length).toBeGreaterThan(4);
    expect(up.length).toBeGreaterThan(4);
    expect(Math.max(...right.map((point) => point.x))).toBe(30);
    expect(Math.min(...up.map((point) => point.y))).toBe(-30);
  });

  it('throws for invalid construction parameters', () => {
    expect(() => regularPolygon({ center: { x: 0, y: 0 }, radius: 10, sides: 2 })).toThrow();
    expect(() => starPolygon({ center: { x: 0, y: 0 }, outerRadius: 10, innerRadius: 5, points: 1 })).toThrow();
  });
});
