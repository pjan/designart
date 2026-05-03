import { describe, expect, it } from 'vitest';
import { sampleRasterMask } from '../../src/lib/sampling';
import { TestRng, bounds, expectInBounds } from './helpers';

function averageDistanceFromCenter(points: { x: number; y: number }[]): number {
  return points.reduce((sum, point) => sum + Math.hypot(point.x - 50, point.y - 50), 0) / points.length;
}

describe('raster mask sampling', () => {
  it('samples a constant field', () => {
    const result = sampleRasterMask(
      { bounds, count: 50, field: { sample: () => 1 }, normalize: 'clamp01' },
      { rng: new TestRng(1) },
    );
    expect(result.terminatedBy).toBe('count');
    expect(result.points).toHaveLength(50);
    result.points.forEach(expectInBounds);
  });

  it('clusters toward high-density field regions', () => {
    const result = sampleRasterMask(
      {
        bounds,
        count: 80,
        field: {
          sample: (x, y) => Math.max(0, 1 - Math.hypot(x - 50, y - 50) / 70),
        },
        normalize: 'clamp01',
        strategy: 'cdfInversion',
      },
      { rng: new TestRng(2) },
    );
    expect(result.terminatedBy).toBe('count');
    expect(averageDistanceFromCenter(result.points)).toBeLessThan(40);
  });

  it('honors threshold and invert options', () => {
    const field = { sample: (x: number) => x / 100 };
    const thresholded = sampleRasterMask(
      { bounds, count: 40, field, threshold: 0.5, normalize: 'clamp01', strategy: 'cdfInversion' },
      { rng: new TestRng(3) },
    );
    const inverted = sampleRasterMask(
      { bounds, count: 40, field, threshold: 0.5, invert: true, normalize: 'clamp01', strategy: 'cdfInversion' },
      { rng: new TestRng(3) },
    );
    expect(Math.min(...thresholded.points.map((point) => point.x))).toBeGreaterThan(45);
    expect(Math.max(...inverted.points.map((point) => point.x))).toBeLessThan(55);
  });

  it('samples Uint8 raster masks and favors bright regions', () => {
    const values = new Uint8Array(10 * 10);
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 5; col++) values[row * 10 + col] = 255;
    }
    const result = sampleRasterMask(
      {
        bounds,
        count: 60,
        raster: { width: 10, height: 10, values, domain: bounds },
        strategy: 'cdfInversion',
      },
      { rng: new TestRng(4) },
    );
    const brightQuadrant = result.points.filter((point) => point.x < 50 && point.y < 50).length;
    expect(result.terminatedBy).toBe('count');
    expect(brightQuadrant).toBeGreaterThan(45);
  });

  it('reads strided raster channels and Float32 values', () => {
    const rgba = new Uint8Array(2 * 2 * 4);
    rgba[0] = 255;
    const strided = sampleRasterMask(
      {
        bounds,
        count: 10,
        raster: { width: 2, height: 2, values: rgba, domain: bounds, stride: 4, channel: 0 },
        strategy: 'cdfInversion',
      },
      { rng: new TestRng(5) },
    );
    const float = sampleRasterMask(
      {
        bounds,
        count: 10,
        raster: { width: 1, height: 1, values: new Float32Array([1]), domain: bounds },
      },
      { rng: new TestRng(5) },
    );
    expect(strided.points.every((point) => point.x < 50 && point.y < 50)).toBe(true);
    expect(float.points).toHaveLength(10);
  });

  it('supports stratified sampling and deterministic output', () => {
    const options = {
      bounds,
      count: 30,
      field: { sample: (x: number, y: number) => (x > y ? 1 : 0.25) },
      normalize: 'clamp01' as const,
      strategy: 'stratified' as const,
    };
    const a = sampleRasterMask(options, { rng: new TestRng(6) });
    const b = sampleRasterMask(options, { rng: new TestRng(6) });
    expect(a).toEqual(b);
    expect(a.terminatedBy).toBe('count');
  });

  it('reports exhausted for all-zero density and validates source options', () => {
    const exhausted = sampleRasterMask(
      { bounds, count: 10, field: { sample: () => 0 } },
      { rng: new TestRng(7) },
    );
    expect(exhausted.terminatedBy).toBe('exhausted');
    expect(exhausted.points).toEqual([]);
    expect(() => sampleRasterMask({ bounds, count: 1, field: { sample: () => 1 }, raster: { width: 1, height: 1, values: new Uint8Array([1]), domain: bounds } }, { rng: new TestRng(1) })).toThrow();
    expect(() => sampleRasterMask({ bounds, count: 1 }, { rng: new TestRng(1) })).toThrow();
    expect(() => sampleRasterMask({ bounds, count: 1, raster: { width: 0, height: 1, values: new Uint8Array(), domain: bounds } }, { rng: new TestRng(1) })).toThrow();
  });

  it('returns empty immediately for count zero and remaps constant fields', () => {
    const empty = sampleRasterMask({ bounds, count: 0, field: { sample: () => 1 } }, { rng: new TestRng(8) });
    const remapped = sampleRasterMask(
      { bounds, count: 10, field: { sample: () => 5 }, normalize: 'remap01' },
      { rng: new TestRng(8) },
    );
    expect(empty).toEqual({ points: [], attempts: 0, rejected: 0, terminatedBy: 'count' });
    expect(remapped.points).toHaveLength(10);
  });
});
