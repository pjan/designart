import { describe, expect, it } from 'vitest';
import { warpPoint, warpPolyline } from '../../src/lib/scalarfield/warp.ts';
import type { ScalarSampler } from '../../src/lib/scalarfield/types.ts';
import type { Vec2 } from '../../src/lib/geometry';

describe('warpPoint', () => {
  it('displaces point by angle when axis is angle', () => {
    // Constant sampler returning 0 -> angle = 0 -> displace along x
    const sampler: ScalarSampler = () => 0;
    const result = warpPoint({ x: 10, y: 20 }, sampler, { amount: 5, axis: 'angle' });
    expect(result.x).toBeCloseTo(15, 5);
    expect(result.y).toBeCloseTo(20, 5);
  });

  it('displaces point by angle 0.25 (PI/2 direction)', () => {
    // Sampler returning 0.25 -> angle = PI/2 -> displace along +y
    const sampler: ScalarSampler = () => 0.25;
    const result = warpPoint({ x: 10, y: 20 }, sampler, { amount: 5, axis: 'angle' });
    expect(result.x).toBeCloseTo(10, 5);
    expect(result.y).toBeCloseTo(25, 5);
  });

  it('displaces point in xy mode with separate samplers', () => {
    const xSampler: ScalarSampler = () => 1;
    const ySampler: ScalarSampler = () => -0.5;
    const result = warpPoint({ x: 10, y: 20 }, xSampler, {
      amount: 10,
      axis: 'xy',
      ySampler,
    });
    expect(result.x).toBeCloseTo(20, 5); // 10 + 1 * 10
    expect(result.y).toBeCloseTo(15, 5); // 20 + (-0.5) * 10
  });

  it('preserves original point when sampler returns NaN', () => {
    const sampler: ScalarSampler = () => NaN;
    const point: Vec2 = { x: 10, y: 20 };
    const result = warpPoint(point, sampler, { amount: 5, axis: 'angle' });
    expect(result.x).toBe(10);
    expect(result.y).toBe(20);
  });

  it('applies scale to sampler coordinates', () => {
    let capturedX = 0;
    let capturedY = 0;
    const sampler: ScalarSampler = (x, y) => {
      capturedX = x;
      capturedY = y;
      return 0;
    };

    warpPoint({ x: 10, y: 20 }, sampler, { amount: 1, scale: 0.1, axis: 'angle' });
    expect(capturedX).toBeCloseTo(1, 5);
    expect(capturedY).toBeCloseTo(2, 5);
  });

  it('accepts ScalarField objects', () => {
    const field = {
      sample: () => 0,
      metadata: { kind: 'noise' as const, rangeKind: 'unit' as const },
    };
    const result = warpPoint({ x: 10, y: 20 }, field, { amount: 5, axis: 'angle' });
    expect(result.x).toBeCloseTo(15, 5);
    expect(result.y).toBeCloseTo(20, 5);
  });
});

describe('warpPolyline', () => {
  const path: Vec2[] = [
    { x: 0, y: 0 },
    { x: 10, y: 0 },
    { x: 20, y: 0 },
    { x: 30, y: 0 },
  ];

  it('warps all points in the polyline', () => {
    const sampler: ScalarSampler = () => 0; // angle = 0 -> +x
    const result = warpPolyline(path, sampler, { amount: 5, axis: 'angle' });

    expect(result).toHaveLength(4);
    for (let i = 0; i < result.length; i++) {
      expect(result[i]!.x).toBeCloseTo(path[i]!.x + 5, 5);
      expect(result[i]!.y).toBeCloseTo(0, 5);
    }
  });

  it('preserves endpoints when preserveEndpoints is true', () => {
    const sampler: ScalarSampler = () => 0;
    const result = warpPolyline(path, sampler, {
      amount: 5,
      axis: 'angle',
      preserveEndpoints: true,
    });

    expect(result).toHaveLength(4);
    // First and last should be unchanged
    expect(result[0]!.x).toBe(0);
    expect(result[0]!.y).toBe(0);
    expect(result[3]!.x).toBe(30);
    expect(result[3]!.y).toBe(0);
    // Middle points should be warped
    expect(result[1]!.x).toBeCloseTo(15, 5);
    expect(result[2]!.x).toBeCloseTo(25, 5);
  });

  it('returns empty array for empty path', () => {
    const sampler: ScalarSampler = () => 0;
    const result = warpPolyline([], sampler, { amount: 5, axis: 'angle' });
    expect(result).toHaveLength(0);
  });

  it('handles single-point path with preserveEndpoints', () => {
    const sampler: ScalarSampler = () => 0;
    const result = warpPolyline([{ x: 5, y: 5 }], sampler, {
      amount: 10,
      axis: 'angle',
      preserveEndpoints: true,
    });
    expect(result).toHaveLength(1);
    // Single point is both first and last, so preserved
    expect(result[0]!.x).toBe(5);
    expect(result[0]!.y).toBe(5);
  });
});
