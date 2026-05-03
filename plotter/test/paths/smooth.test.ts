import { describe, expect, it } from 'vitest';
import { smoothPolyline } from '../../src/lib/paths';
import { expectPointClose } from './helpers';

describe('path smoothing', () => {
  const points = [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 2, y: 9 },
    { x: 3, y: 0 },
    { x: 4, y: 0 },
  ];

  it('applies the fidenza9 weighted kernel without mutating input', () => {
    const copy = points.map((point) => ({ ...point }));
    const smoothed = smoothPolyline(points, { kernel: 'fidenza9' });
    expect(points).toEqual(copy);
    expectPointClose(smoothed[2]!, { x: 2, y: 3 });
  });

  it('supports chaikin, laplacian, and gaussian kernels', () => {
    expect(smoothPolyline(points, { kernel: 'chaikin' }).length).toBeGreaterThan(points.length);
    expect(smoothPolyline(points, { kernel: 'laplacian' })).toHaveLength(points.length);
    expect(smoothPolyline(points, { kernel: 'gaussian', gaussianSigma: 1 })).toHaveLength(points.length);
  });
});

