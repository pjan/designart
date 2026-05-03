import { describe, expect, it } from 'vitest';
import { contourPoints } from '../../src/lib/sampling';
import { scalarFieldFromSampler } from '../../src/lib/scalarfield';
import { bounds, expectInBounds } from './helpers';

describe('contourPoints', () => {
  it('extracts deterministic contour points in scanline order', () => {
    const points = contourPoints({
      bounds,
      cellSize: 20,
      value: 0.5,
      field: scalarFieldFromSampler((x) => x / 100, { kind: 'formula', rangeKind: 'unit' }),
    });
    expect(points.length).toBeGreaterThan(0);
    expect(points.every((point) => Math.abs(point.x - 50) < 1e-6)).toBe(true);
    points.forEach(expectInBounds);
  });

  it('supports spacing over contour fragments', () => {
    const points = contourPoints({
      bounds,
      cellSize: 20,
      spacing: 10,
      value: 0.5,
      field: scalarFieldFromSampler((x) => x / 100, { kind: 'formula', rangeKind: 'unit' }),
    });
    expect(points.length).toBeGreaterThan(0);
    points.forEach(expectInBounds);
  });
});

