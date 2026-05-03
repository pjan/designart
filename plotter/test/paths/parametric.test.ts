import { describe, expect, it } from 'vitest';
import {
  archimedeanSpiral,
  fermatSpiral,
  lissajousPath,
  logarithmicSpiral,
  parametricPath,
  superformulaPath,
} from '../../src/lib/paths';

describe('parametricPath', () => {
  it('returns empty for resolution 0', () => {
    const result = parametricPath(() => ({ x: 0, y: 0 }), { tMin: 0, tMax: 1, resolution: 0 });
    expect(result).toEqual([]);
  });

  it('respects includeStart=false', () => {
    const result = parametricPath(
      (t) => ({ x: t, y: t }),
      { tMin: 0, tMax: 1, resolution: 4, includeStart: false },
    );
    expect(result[0]!.x).toBeCloseTo(0.25, 5);
  });

  it('respects includeEnd=false', () => {
    const result = parametricPath(
      (t) => ({ x: t, y: t }),
      { tMin: 0, tMax: 1, resolution: 4, includeEnd: false },
    );
    expect(result[result.length - 1]!.x).toBeCloseTo(0.75, 5);
  });

  it('evaluates simple linear parametric', () => {
    const result = parametricPath(
      (t) => ({ x: t * 10, y: t * 5 }),
      { tMin: 0, tMax: 1, resolution: 10 },
    );
    expect(result.length).toBe(11);
    expect(result[0]!.x).toBeCloseTo(0);
    expect(result[result.length - 1]!.x).toBeCloseTo(10);
  });
});

describe('archimedeanSpiral', () => {
  it('radius increases by approximately spacing per turn', () => {
    const result = archimedeanSpiral({
      center: { x: 0, y: 0 },
      spacing: 5,
      thetaEnd: 4 * Math.PI,
      resolution: 200,
    });
    expect(result.length).toBe(201);
    // After one full turn (2π), radius should be ~spacing
    const atOneTurn = result[100]!; // roughly at 2π
    const r = Math.hypot(atOneTurn.x, atOneTurn.y);
    expect(r).toBeCloseTo(5, 0);
  });

  it('starts from radiusStart', () => {
    const result = archimedeanSpiral({
      center: { x: 0, y: 0 },
      spacing: 5,
      radiusStart: 10,
      thetaEnd: 0.001,
      resolution: 1,
    });
    const r = Math.hypot(result[0]!.x, result[0]!.y);
    expect(r).toBeCloseTo(10, 1);
  });
});

describe('logarithmicSpiral', () => {
  it('radius follows a * exp(b * theta)', () => {
    const a = 1;
    const b = 0.2;
    const result = logarithmicSpiral({
      center: { x: 0, y: 0 },
      a,
      b,
      thetaEnd: 6 * Math.PI,
      resolution: 100,
    });
    // Check a point mid-way
    const midIdx = 50;
    const theta = (midIdx / 100) * 6 * Math.PI;
    const expectedR = a * Math.exp(b * theta);
    const actualR = Math.hypot(result[midIdx]!.x, result[midIdx]!.y);
    expect(actualR).toBeCloseTo(expectedR, 1);
  });
});

describe('fermatSpiral', () => {
  it('radius follows a * sqrt(theta)', () => {
    const a = 2;
    const result = fermatSpiral({
      center: { x: 0, y: 0 },
      a,
      thetaEnd: 10 * Math.PI,
      resolution: 100,
    });
    const midIdx = 50;
    const theta = (midIdx / 100) * 10 * Math.PI;
    const expectedR = a * Math.sqrt(theta);
    const actualR = Math.hypot(result[midIdx]!.x, result[midIdx]!.y);
    expect(actualR).toBeCloseTo(expectedR, 1);
  });
});

describe('superformulaPath', () => {
  it('produces a circle-like shape with m=4, n1=n2=n3=2', () => {
    const result = superformulaPath({
      center: { x: 0, y: 0 },
      scale: 1,
      m: 4,
      n1: 2,
      n2: 2,
      n3: 2,
      resolution: 100,
    });
    expect(result.length).toBe(101);
    // All points should be at similar radii (circle-like)
    const radii = result.map(p => Math.hypot(p.x, p.y));
    const minR = Math.min(...radii);
    const maxR = Math.max(...radii);
    // For m=4, n1=n2=n3=2, shape is a "squircle" - not exactly circular
    // but radii shouldn't vary wildly
    expect(maxR / minR).toBeLessThan(2);
  });

  it('respects scale', () => {
    const small = superformulaPath({
      center: { x: 0, y: 0 },
      scale: 1,
      m: 3,
      n1: 1,
      n2: 1,
      n3: 1,
      resolution: 20,
    });
    const big = superformulaPath({
      center: { x: 0, y: 0 },
      scale: 10,
      m: 3,
      n1: 1,
      n2: 1,
      n3: 1,
      resolution: 20,
    });
    const rSmall = Math.hypot(small[5]!.x, small[5]!.y);
    const rBig = Math.hypot(big[5]!.x, big[5]!.y);
    expect(rBig / rSmall).toBeCloseTo(10, 1);
  });
});

describe('lissajousPath', () => {
  it('produces a figure-8 with freqX=1, freqY=2', () => {
    const result = lissajousPath({
      center: { x: 0, y: 0 },
      amplitudeX: 5,
      amplitudeY: 5,
      freqX: 1,
      freqY: 2,
      resolution: 100,
    });
    expect(result.length).toBe(101);
    // The y values should cross zero more than x values
    let yCrossings = 0;
    for (let i = 1; i < result.length; i++) {
      if (result[i - 1]!.y * result[i]!.y < 0) yCrossings++;
    }
    // freqY=2 means y crosses zero more often
    expect(yCrossings).toBeGreaterThan(2);
  });

  it('respects custom tMin/tMax', () => {
    const result = lissajousPath({
      center: { x: 0, y: 0 },
      amplitudeX: 1,
      amplitudeY: 1,
      freqX: 1,
      freqY: 1,
      tMin: 0,
      tMax: Math.PI,
      resolution: 10,
    });
    expect(result.length).toBe(11);
  });

  it('centers correctly', () => {
    const result = lissajousPath({
      center: { x: 100, y: 200 },
      amplitudeX: 5,
      amplitudeY: 5,
      freqX: 1,
      freqY: 1,
      resolution: 100,
    });
    // Average x and y should be near center
    const avgX = result.reduce((s, p) => s + p.x, 0) / result.length;
    const avgY = result.reduce((s, p) => s + p.y, 0) / result.length;
    expect(avgX).toBeCloseTo(100, 0);
    expect(avgY).toBeCloseTo(200, 0);
  });
});
