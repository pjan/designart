import { describe, expect, it } from 'vitest';
import { buildRibbonGeometry } from '../../src/lib/ribbons/geometry.ts';
import { ribbonBounds, ribbonSafeBounds, ribbonSafeInset } from '../../src/lib/ribbons/bounds.ts';

describe('ribbon bounds', () => {
  it('computes bounds from polygon points', () => {
    const ribbon = buildRibbonGeometry(
      [{ x: 0, y: 0 }, { x: 10, y: 0 }],
      { width: { type: 'constant', width: 4 } },
    );
    expect(ribbonBounds(ribbon)).toEqual({ minX: 0, minY: -2, maxX: 10, maxY: 2 });
  });

  it('computes safe inset from Fidenza ribbon semantics', () => {
    expect(ribbonSafeInset({
      borderWidth: 10,
      marginInset: 5,
      edgeBleed: 3,
      stepLength: 4,
      width: 20,
    })).toBe(22);
  });

  it('computes safe bounds from safe inset', () => {
    expect(ribbonSafeBounds({
      canvasWidth: 100,
      canvasHeight: 80,
      borderWidth: 10,
      marginInset: 0,
      edgeBleed: 0,
      stepLength: 2,
      width: 8,
    })).toEqual({ minX: 14, minY: 14, maxX: 86, maxY: 66 });
  });
});
