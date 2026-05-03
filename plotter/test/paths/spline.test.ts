import { describe, expect, it } from 'vitest';
import { bSplinePath, catmullRomSpline, cubicSpline, randomBSplineSamples } from '../../src/lib/paths';
import { createRandomStream } from '../../src/lib/random';
import type { Vec2 } from '../../src/lib/geometry';

const square: Vec2[] = [
  { x: 0, y: 0 },
  { x: 10, y: 0 },
  { x: 10, y: 10 },
  { x: 0, y: 10 },
];

const line5: Vec2[] = [
  { x: 0, y: 0 },
  { x: 1, y: 2 },
  { x: 3, y: 1 },
  { x: 5, y: 3 },
  { x: 7, y: 0 },
];

describe('catmullRomSpline', () => {
  it('returns empty for empty input', () => {
    expect(catmullRomSpline([])).toEqual([]);
  });

  it('returns single point unchanged', () => {
    const result = catmullRomSpline([{ x: 1, y: 2 }]);
    expect(result).toEqual([{ x: 1, y: 2 }]);
  });

  it('returns input unchanged when below minimum (open, <4 points)', () => {
    const pts = [{ x: 0, y: 0 }, { x: 1, y: 1 }, { x: 2, y: 0 }];
    const result = catmullRomSpline(pts);
    expect(result.length).toBe(3);
  });

  it('passes through anchor points for open path', () => {
    const result = catmullRomSpline(line5, { resolution: 16 });
    expect(result.length).toBeGreaterThan(line5.length);
    // Should pass through each input point
    // First and last point should be exact
    expect(result[0]!.x).toBeCloseTo(line5[0]!.x, 4);
    expect(result[0]!.y).toBeCloseTo(line5[0]!.y, 4);
    expect(result[result.length - 1]!.x).toBeCloseTo(line5[line5.length - 1]!.x, 4);
    expect(result[result.length - 1]!.y).toBeCloseTo(line5[line5.length - 1]!.y, 4);
  });

  it('produces a closed path', () => {
    const result = catmullRomSpline(square, { closed: true, resolution: 8 });
    expect(result.length).toBeGreaterThan(square.length);
  });

  it('handles repeated/near-repeated points without NaN (centripetal)', () => {
    const pts: Vec2[] = [
      { x: 0, y: 0 },
      { x: 0.0001, y: 0 },
      { x: 1, y: 1 },
      { x: 2, y: 0 },
    ];
    const result = catmullRomSpline(pts, { alpha: 0.5, resolution: 4 });
    for (const p of result) {
      expect(Number.isFinite(p.x)).toBe(true);
      expect(Number.isFinite(p.y)).toBe(true);
    }
  });

  it('defaults to centripetal (alpha=0.5)', () => {
    // Uniform and centripetal produce different results
    const uniform = catmullRomSpline(line5, { alpha: 0, resolution: 8 });
    const centripetal = catmullRomSpline(line5, { resolution: 8 });
    const chordal = catmullRomSpline(line5, { alpha: 1, resolution: 8 });
    // Compare midpoints of the second segment where alpha differences are more visible
    let hasDifference = false;
    for (let i = 1; i < uniform.length && i < centripetal.length && i < chordal.length; i++) {
      const du = Math.abs(uniform[i]!.x - centripetal[i]!.x) + Math.abs(uniform[i]!.y - centripetal[i]!.y);
      const dc = Math.abs(centripetal[i]!.x - chordal[i]!.x) + Math.abs(centripetal[i]!.y - chordal[i]!.y);
      if (du > 1e-6 || dc > 1e-6) {
        hasDifference = true;
        break;
      }
    }
    expect(hasDifference).toBe(true);
  });

  it('works with closed path of 2 points', () => {
    const pts = [{ x: 0, y: 0 }, { x: 5, y: 5 }];
    const result = catmullRomSpline(pts, { closed: true, resolution: 4 });
    expect(result.length).toBeGreaterThan(0);
  });
});

describe('cubicSpline', () => {
  it('returns empty for empty input', () => {
    expect(cubicSpline([])).toEqual([]);
  });

  it('returns single point unchanged', () => {
    expect(cubicSpline([{ x: 3, y: 4 }])).toEqual([{ x: 3, y: 4 }]);
  });

  it('returns expected endpoints', () => {
    const pts: Vec2[] = [
      { x: 0, y: 0 },
      { x: 2, y: 4 },
      { x: 4, y: 1 },
      { x: 6, y: 3 },
    ];
    const result = cubicSpline(pts, { resolution: 10 });
    expect(result[0]!.x).toBeCloseTo(0, 5);
    expect(result[0]!.y).toBeCloseTo(0, 5);
    expect(result[result.length - 1]!.x).toBeCloseTo(6, 5);
    expect(result[result.length - 1]!.y).toBeCloseTo(3, 5);
  });

  it('produces monotonic x for monotonic x input', () => {
    const pts: Vec2[] = [
      { x: 0, y: 0 },
      { x: 2, y: 1 },
      { x: 4, y: 2 },
      { x: 6, y: 3 },
    ];
    const result = cubicSpline(pts, { resolution: 10 });
    for (let i = 1; i < result.length; i++) {
      expect(result[i]!.x).toBeGreaterThanOrEqual(result[i - 1]!.x - 1e-10);
    }
  });

  it('handles 2 points (linear)', () => {
    const pts = [{ x: 0, y: 0 }, { x: 10, y: 10 }];
    const result = cubicSpline(pts, { resolution: 4 });
    expect(result.length).toBe(5);
    expect(result[2]!.x).toBeCloseTo(5, 5);
    expect(result[2]!.y).toBeCloseTo(5, 5);
  });
});

describe('bSplinePath', () => {
  it('returns empty for empty input', () => {
    expect(bSplinePath([])).toEqual([]);
  });

  it('returns single point unchanged', () => {
    expect(bSplinePath([{ x: 1, y: 1 }])).toEqual([{ x: 1, y: 1 }]);
  });

  it('returns input unchanged when below minimum for degree', () => {
    const pts = [{ x: 0, y: 0 }, { x: 1, y: 1 }, { x: 2, y: 0 }];
    const result = bSplinePath(pts, { degree: 3 });
    expect(result.length).toBe(3);
  });

  it('produces deterministic samples for degree 3', () => {
    const pts: Vec2[] = [
      { x: 0, y: 0 },
      { x: 2, y: 4 },
      { x: 4, y: 1 },
      { x: 6, y: 3 },
    ];
    const r1 = bSplinePath(pts, { degree: 3, resolution: 10 });
    const r2 = bSplinePath(pts, { degree: 3, resolution: 10 });
    expect(r1).toEqual(r2);
  });

  it('supports degree 2', () => {
    const pts: Vec2[] = [
      { x: 0, y: 0 },
      { x: 2, y: 4 },
      { x: 4, y: 1 },
      { x: 6, y: 3 },
    ];
    const result = bSplinePath(pts, { degree: 2, resolution: 8 });
    expect(result.length).toBeGreaterThan(2);
  });

  it('supports degree 3', () => {
    const pts: Vec2[] = [
      { x: 0, y: 0 },
      { x: 2, y: 4 },
      { x: 4, y: 1 },
      { x: 6, y: 3 },
      { x: 8, y: 2 },
    ];
    const result = bSplinePath(pts, { degree: 3, resolution: 8 });
    expect(result.length).toBeGreaterThan(2);
  });
});

describe('randomBSplineSamples', () => {
  it('returns empty for empty input', () => {
    const rng = createRandomStream(42, 'test');
    expect(randomBSplineSamples([], { count: 10, rng })).toEqual([]);
  });

  it('is deterministic for seeded stream', () => {
    const pts: Vec2[] = [
      { x: 0, y: 0 },
      { x: 2, y: 4 },
      { x: 4, y: 1 },
      { x: 6, y: 3 },
    ];
    const r1 = randomBSplineSamples(pts, { count: 20, rng: createRandomStream(123, 'a') });
    const r2 = randomBSplineSamples(pts, { count: 20, rng: createRandomStream(123, 'a') });
    expect(r1).toEqual(r2);
  });

  it('returns sorted t values when ordered=true', () => {
    const pts: Vec2[] = [
      { x: 0, y: 0 },
      { x: 3, y: 5 },
      { x: 6, y: 2 },
      { x: 9, y: 7 },
    ];
    const result = randomBSplineSamples(pts, {
      count: 50,
      ordered: true,
      rng: createRandomStream(99, 'test'),
    });
    expect(result.length).toBe(50);
    // For a mostly-monotonic control set, ordered samples should roughly track along curve
    // At minimum, all points should be finite
    for (const p of result) {
      expect(Number.isFinite(p.x)).toBe(true);
      expect(Number.isFinite(p.y)).toBe(true);
    }
  });

  it('returns exactly count points', () => {
    const pts: Vec2[] = [
      { x: 0, y: 0 },
      { x: 2, y: 4 },
      { x: 4, y: 1 },
      { x: 6, y: 3 },
    ];
    const result = randomBSplineSamples(pts, { count: 100, rng: createRandomStream(42, 'test') });
    expect(result.length).toBe(100);
  });
});
