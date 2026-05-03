import { describe, expect, it } from 'vitest';
import { polylinePoints, rectEdgePoints } from '../../src/lib/sampling';
import { TestRng, bounds, expectInBounds } from './helpers';

describe('path sampling', () => {
  it('samples rect edges', () => {
    expect(rectEdgePoints({ bounds, spacing: 50, edges: ['top'] }))
      .toEqual([{ x: 0, y: 0 }, { x: 50, y: 0 }, { x: 100, y: 0 }]);
  });

  it('applies deterministic edge jitter', () => {
    const a = rectEdgePoints({ bounds, spacing: 50, edges: ['top'], jitter: 2 }, { rng: new TestRng(1) });
    const b = rectEdgePoints({ bounds, spacing: 50, edges: ['top'], jitter: 2 }, { rng: new TestRng(1) });
    expect(a).toEqual(b);
    a.forEach(expectInBounds);
  });

  it('carries polyline spacing across segment boundaries', () => {
    const points = polylinePoints({
      path: [{ x: 0, y: 0 }, { x: 30, y: 0 }, { x: 100, y: 0 }],
      spacing: 50,
      includeEndpoints: true,
    });
    expect(points).toEqual([{ x: 0, y: 0 }, { x: 50, y: 0 }, { x: 100, y: 0 }]);
  });
});

