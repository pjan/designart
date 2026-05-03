import { describe, expect, it } from 'vitest';
import {
  computeScalarFieldStats,
  createScalarField,
  createValueNoise3D,
  getNoiseStats,
  normalizeByStats,
  sampleDerivatives,
  sampleGradient,
  sampleLaplacian,
} from '../../src/lib/scalarfield';
import { createRandomStream } from '../../src/lib/random';

describe('scalar field analysis', () => {
  it('computes stats over a scalar field domain', () => {
    const field = createScalarField({
      type: 'linearGradient',
      from: { x: 0, y: 0 },
      to: { x: 10, y: 0 },
    });

    const stats = computeScalarFieldStats(field, { x: 0, y: 0, width: 10, height: 10 }, 3, 3);

    expect(stats.min).toBe(0);
    expect(stats.max).toBe(1);
    expect(stats.mean).toBeCloseTo(0.5, 12);
    expect(stats.count).toBe(9);
  });

  it('normalizes a field by precomputed stats', () => {
    const field = createScalarField({ type: 'constant', value: 5 });
    const normalized = normalizeByStats(field, {
      min: 3,
      max: 7,
      mean: 5,
      variance: 1,
      stdDev: 1,
      count: 1,
    });

    expect(normalized.sample(0, 0)).toBe(0.5);
    expect(normalized.metadata.rangeKind).toBe('unit');
  });

  it('samples finite-difference derivatives', () => {
    const field = createScalarField({
      type: 'formula',
      expression: 'x * 2 + y * 3',
      outputRange: 'unbounded',
    });

    const gradient = sampleGradient(field, 10, 20, 1);
    const derivatives = sampleDerivatives(field, 10, 20, 1);

    expect(gradient.x).toBeCloseTo(2, 12);
    expect(gradient.y).toBeCloseTo(3, 12);
    expect(sampleLaplacian(field, 10, 20, 1)).toBeCloseTo(0, 12);
    expect(derivatives.gradientMagnitude).toBeCloseTo(Math.sqrt(13), 12);
  });

  it('keeps existing grid noise stats semantics', () => {
    const noise = createValueNoise3D(createRandomStream(99, 'noise'));
    const stats = getNoiseStats(
      noise,
      { columns: 5, rows: 10, cellWidthPx: 20, cellHeightPx: 20 },
      10,
      0,
    );

    expect(stats.min).toBeLessThan(stats.max);
    expect(stats.mean).toBeGreaterThan(stats.min);
    expect(stats.mean).toBeLessThan(stats.max);
  });
});
