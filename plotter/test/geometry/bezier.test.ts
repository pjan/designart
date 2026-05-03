import { describe, expect, it } from 'vitest';
import {
  adaptiveCubicBezierToPolyline,
  adaptiveQuadraticBezierToPolyline,
  cubicBezier,
  cubicBezierBounds,
  cubicBezierClone,
  cubicBezierFromQuadratic,
  cubicBezierLength,
  cubicBezierNormal,
  cubicBezierPoint,
  cubicBezierReverse,
  cubicBezierSplit,
  cubicBezierTangent,
  cubicBezierToPolyline,
  quadraticBezier,
  quadraticBezierBounds,
  quadraticBezierClone,
  quadraticBezierLength,
  quadraticBezierNormal,
  quadraticBezierPoint,
  quadraticBezierReverse,
  quadraticBezierSplit,
  quadraticBezierTangent,
  quadraticBezierToPolyline,
} from '../../src/lib/geometry';

describe('geometry bezier helpers', () => {
  it('constructs and clones immutable quadratic and cubic curve data', () => {
    const p0 = { x: 0, y: 0 };
    const c = { x: 1, y: 2 };
    const p1 = { x: 2, y: 0 };
    const q = quadraticBezier(p0, c, p1);
    p0.x = 10;
    c.y = 10;

    expect(q).toEqual({ p0: { x: 0, y: 0 }, c: { x: 1, y: 2 }, p1: { x: 2, y: 0 } });
    expect(q.p0).not.toBe(p0);

    const qc = quadraticBezierClone(q);
    expect(qc).toEqual(q);
    expect(qc.p0).not.toBe(q.p0);

    const cubic = cubicBezier({ x: 0, y: 0 }, { x: 1, y: 3 }, { x: 3, y: 3 }, { x: 4, y: 0 });
    const clone = cubicBezierClone(cubic);
    expect(clone).toEqual(cubic);
    expect(clone.c0).not.toBe(cubic.c0);
  });

  it('evaluates quadratic and cubic endpoints and midpoints without clamping t', () => {
    const q = quadraticBezier({ x: 0, y: 0 }, { x: 1, y: 2 }, { x: 2, y: 0 });
    expect(quadraticBezierPoint(q, 0)).toEqual({ x: 0, y: 0 });
    expect(quadraticBezierPoint(q, 0.5)).toEqual({ x: 1, y: 1 });
    expect(quadraticBezierPoint(q, 1)).toEqual({ x: 2, y: 0 });
    expect(quadraticBezierPoint(q, -1)).toEqual({ x: -2, y: -8 });

    const c = cubicBezier({ x: 0, y: 0 }, { x: 0, y: 2 }, { x: 2, y: 2 }, { x: 2, y: 0 });
    expect(cubicBezierPoint(c, 0)).toEqual({ x: 0, y: 0 });
    expect(cubicBezierPoint(c, 0.5)).toEqual({ x: 1, y: 1.5 });
    expect(cubicBezierPoint(c, 1)).toEqual({ x: 2, y: 0 });
  });

  it('computes raw tangents and normal fallback for degenerate curves', () => {
    const q = quadraticBezier({ x: 0, y: 0 }, { x: 1, y: 2 }, { x: 2, y: 0 });
    expect(quadraticBezierTangent(q, 0)).toEqual({ x: 2, y: 4 });
    expect(quadraticBezierTangent(q, 0.5)).toEqual({ x: 2, y: 0 });
    expect(quadraticBezierNormal(q, 0.5)).toEqual({ x: -0, y: 1 });

    const c = cubicBezier({ x: 0, y: 0 }, { x: 0, y: 2 }, { x: 2, y: 2 }, { x: 2, y: 0 });
    expect(cubicBezierTangent(c, 0)).toEqual({ x: 0, y: 6 });
    expect(cubicBezierTangent(c, 1)).toEqual({ x: 0, y: -6 });
    expect(cubicBezierNormal(c, 0).x).toBeCloseTo(-1);
    expect(cubicBezierNormal(c, 0).y).toBeCloseTo(0);

    const degenerate = quadraticBezier({ x: 1, y: 1 }, { x: 1, y: 1 }, { x: 1, y: 1 });
    expect(quadraticBezierNormal(degenerate, 0.5, { x: 1, y: 0 })).toEqual({ x: 1, y: 0 });
  });

  it('elevates quadratic curves to exactly equivalent cubics', () => {
    const q = quadraticBezier({ x: 0, y: 0 }, { x: 3, y: 6 }, { x: 6, y: 0 });
    const c = cubicBezierFromQuadratic(q);

    expect(c).toEqual({
      p0: { x: 0, y: 0 },
      c0: { x: 2, y: 4 },
      c1: { x: 4, y: 4 },
      p1: { x: 6, y: 0 },
    });

    for (const t of [0, 0.2, 0.5, 0.8, 1]) {
      const qp = quadraticBezierPoint(q, t);
      const cp = cubicBezierPoint(c, t);
      expect(cp.x).toBeCloseTo(qp.x);
      expect(cp.y).toBeCloseTo(qp.y);
    }
  });

  it('reverses curves while preserving the shape with reversed parameter direction', () => {
    const q = quadraticBezier({ x: 0, y: 0 }, { x: 1, y: 2 }, { x: 2, y: 0 });
    const qr = quadraticBezierReverse(q);
    expect(qr).toEqual({ p0: { x: 2, y: 0 }, c: { x: 1, y: 2 }, p1: { x: 0, y: 0 } });
    expect(quadraticBezierPoint(qr, 0.25)).toEqual(quadraticBezierPoint(q, 0.75));

    const c = cubicBezier({ x: 0, y: 0 }, { x: 1, y: 3 }, { x: 4, y: 3 }, { x: 5, y: 0 });
    const cr = cubicBezierReverse(c);
    expect(cr).toEqual({ p0: { x: 5, y: 0 }, c0: { x: 4, y: 3 }, c1: { x: 1, y: 3 }, p1: { x: 0, y: 0 } });
    expect(cubicBezierPoint(cr, 0.25).x).toBeCloseTo(cubicBezierPoint(c, 0.75).x);
    expect(cubicBezierPoint(cr, 0.25).y).toBeCloseTo(cubicBezierPoint(c, 0.75).y);
  });

  it('computes exact bounds including interior extrema and degenerate derivative cases', () => {
    const q = quadraticBezier({ x: 0, y: 0 }, { x: 1, y: 2 }, { x: 2, y: 0 });
    expect(quadraticBezierBounds(q)).toEqual({ minX: 0, minY: 0, maxX: 2, maxY: 1 });

    const c = cubicBezier({ x: 0, y: 0 }, { x: 0, y: 3 }, { x: 3, y: 3 }, { x: 3, y: 0 });
    const bounds = cubicBezierBounds(c);
    expect(bounds.minX).toBeCloseTo(0);
    expect(bounds.minY).toBeCloseTo(0);
    expect(bounds.maxX).toBeCloseTo(3);
    expect(bounds.maxY).toBeCloseTo(2.25);

    const line = cubicBezier({ x: 0, y: 0 }, { x: 1, y: 1 }, { x: 2, y: 2 }, { x: 3, y: 3 });
    expect(cubicBezierBounds(line)).toEqual({ minX: 0, minY: 0, maxX: 3, maxY: 3 });
  });

  it('splits curves at clamped t and preserves the shared split point', () => {
    const q = quadraticBezier({ x: 0, y: 0 }, { x: 1, y: 2 }, { x: 2, y: 0 });
    const [ql, qr] = quadraticBezierSplit(q, 0.5);
    expect(ql.p0).toEqual(q.p0);
    expect(ql.p1).toEqual({ x: 1, y: 1 });
    expect(qr.p0).toEqual({ x: 1, y: 1 });
    expect(qr.p1).toEqual(q.p1);

    const c = cubicBezier({ x: 0, y: 0 }, { x: 0, y: 2 }, { x: 2, y: 2 }, { x: 2, y: 0 });
    const [clampedLeft, clampedRight] = cubicBezierSplit(c, -1);
    expect(clampedLeft.p0).toEqual(c.p0);
    expect(clampedLeft.p1).toEqual(c.p0);
    expect(clampedRight).toEqual(c);
  });

  it('computes Bezier lengths with fixed Gauss-Legendre quadrature', () => {
    const qLine = quadraticBezier({ x: 0, y: 0 }, { x: 5, y: 0 }, { x: 10, y: 0 });
    expect(quadraticBezierLength(qLine)).toBeCloseTo(10);

    const cLine = cubicBezier({ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 8, y: 0 }, { x: 10, y: 0 });
    expect(cubicBezierLength(cLine)).toBeCloseTo(10);

    const curved = cubicBezier({ x: 0, y: 0 }, { x: 0, y: 2 }, { x: 2, y: 2 }, { x: 2, y: 0 });
    expect(cubicBezierLength(curved)).toBeGreaterThan(2);
    expect(cubicBezierLength(cubicBezier({ x: 1, y: 1 }, { x: 1, y: 1 }, { x: 1, y: 1 }, { x: 1, y: 1 }))).toBe(0);
  });

  it('converts curves to fixed and adaptive polylines with endpoint controls', () => {
    const q = quadraticBezier({ x: 0, y: 0 }, { x: 1, y: 2 }, { x: 2, y: 0 });
    expect(quadraticBezierToPolyline(q, { segments: 2 })).toEqual([
      { x: 0, y: 0 },
      { x: 1, y: 1 },
      { x: 2, y: 0 },
    ]);
    expect(quadraticBezierToPolyline(q, { segments: 2, includeStart: false, includeEnd: false })).toEqual([{ x: 1, y: 1 }]);
    expect(quadraticBezierToPolyline(q, { segments: 0 }).length).toBe(2);

    const c = cubicBezier({ x: 0, y: 0 }, { x: 0, y: 3 }, { x: 3, y: 3 }, { x: 3, y: 0 });
    expect(cubicBezierToPolyline(c, { segments: 1 })).toEqual([c.p0, c.p1]);
    expect(adaptiveQuadraticBezierToPolyline(q, { tolerance: 0, maxDepth: 3 }).length).toBeGreaterThan(2);
    expect(adaptiveCubicBezierToPolyline(c, { tolerance: 0.25, maxDepth: 8 }).length).toBeGreaterThan(2);
  });
});
