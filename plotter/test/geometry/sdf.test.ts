import { describe, expect, it } from 'vitest';
import { sdfCircle, sdfEllipse, sdfForShape, sdfPolygon } from '../../src/lib/geometry';

describe('geometry SDF helpers', () => {
  it('computes circle signed distance', () => {
    const sdf = sdfCircle({ type: 'circle', center: { x: 100, y: 200 }, radius: 50 });
    expect(sdf(100, 200)).toBeCloseTo(-50);
    expect(sdf(150, 200)).toBeCloseTo(0);
    expect(sdf(200, 200)).toBeCloseTo(50);
  });

  it('computes unrotated and rotated ellipse signed distance', () => {
    const ellipse = sdfEllipse({ type: 'ellipse', center: { x: 0, y: 0 }, rx: 80, ry: 40 });
    expect(ellipse(0, 0)).toBeLessThan(0);
    expect(ellipse(80, 0)).toBeCloseTo(0, 2);
    expect(ellipse(0, 50)).toBeGreaterThan(0);

    const angle = Math.PI / 4;
    const rotated = sdfEllipse({ type: 'ellipse', center: { x: 0, y: 0 }, rx: 80, ry: 40, rotation: angle });
    expect(rotated(Math.cos(angle) * 80, Math.sin(angle) * 80)).toBeCloseTo(0, 1);
  });

  it('computes polygon signed distance for convex and concave polygons', () => {
    const square = sdfPolygon({
      type: 'polygon',
      points: [
        { x: -50, y: -50 },
        { x: 50, y: -50 },
        { x: 50, y: 50 },
        { x: -50, y: 50 },
      ],
    });
    expect(square(0, 0)).toBeCloseTo(-50);
    expect(square(50, 0)).toBeCloseTo(0);
    expect(square(60, 0)).toBeCloseTo(10);

    const lShape = sdfPolygon({
      type: 'polygon',
      points: [
        { x: 0, y: 0 },
        { x: 100, y: 0 },
        { x: 100, y: 50 },
        { x: 50, y: 50 },
        { x: 50, y: 100 },
        { x: 0, y: 100 },
      ],
    });
    expect(lShape(25, 75)).toBeLessThan(0);
    expect(lShape(75, 75)).toBeGreaterThan(0);
  });

  it('applies rounded polygon SDF as base distance minus corner radius', () => {
    const points = [
      { x: -50, y: -50 },
      { x: 50, y: -50 },
      { x: 50, y: 50 },
      { x: -50, y: 50 },
    ];
    const sharp = sdfPolygon({ type: 'polygon', points });
    const rounded = sdfPolygon({ type: 'polygon', points, cornerRadius: 10 });
    expect(rounded(60, 0)).toBeCloseTo(sharp(60, 0) - 10);
    expect(rounded(0, 0)).toBeCloseTo(sharp(0, 0) - 10);
  });

  it('dispatches SDFs by shape type', () => {
    expect(sdfForShape({ type: 'circle', center: { x: 0, y: 0 }, radius: 10 })(10, 0)).toBeCloseTo(0);
    expect(sdfForShape({ type: 'ellipse', center: { x: 0, y: 0 }, rx: 20, ry: 10 })(20, 0)).toBeCloseTo(0);
    expect(sdfForShape({
      type: 'polygon',
      points: [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 0, y: 10 }],
    })(0, 0)).toBeCloseTo(0);
  });
});
