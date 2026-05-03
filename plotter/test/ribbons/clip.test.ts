import { describe, expect, it } from 'vitest';
import { buildRibbonGeometry } from '../../src/lib/ribbons/geometry.ts';
import { clipRibbonPolygonToAABB, clipRibbonSpineToAABB } from '../../src/lib/ribbons/clip.ts';

describe('ribbon clipping', () => {
  const bounds = { minX: 0, minY: 0, maxX: 10, maxY: 10 };

  it('clips spine segments to an AABB and returns fragments', () => {
    const fragments = clipRibbonSpineToAABB(
      [{ x: -5, y: 5 }, { x: 5, y: 5 }, { x: 15, y: 5 }],
      bounds,
    );
    expect(fragments).toHaveLength(1);
    expect(fragments[0]![0]!.x).toBeCloseTo(0);
    expect(fragments[0]![fragments[0]!.length - 1]!.x).toBeCloseTo(10);
  });

  it('splits disconnected spine fragments', () => {
    const fragments = clipRibbonSpineToAABB(
      [
        { x: -5, y: 2 }, { x: 5, y: 2 },
        { x: 15, y: 20 }, { x: -5, y: 8 }, { x: 5, y: 8 },
      ],
      bounds,
    );
    expect(fragments.length).toBeGreaterThanOrEqual(2);
  });

  it('clips ribbon polygon points to the AABB', () => {
    const ribbon = buildRibbonGeometry(
      [{ x: -5, y: 5 }, { x: 15, y: 5 }],
      { width: { type: 'constant', width: 4 } },
    );
    const clipped = clipRibbonPolygonToAABB(ribbon, bounds);
    expect(clipped.length).toBeGreaterThan(0);
    for (const point of clipped) {
      expect(point.x).toBeGreaterThanOrEqual(bounds.minX - 1e-9);
      expect(point.x).toBeLessThanOrEqual(bounds.maxX + 1e-9);
      expect(point.y).toBeGreaterThanOrEqual(bounds.minY - 1e-9);
      expect(point.y).toBeLessThanOrEqual(bounds.maxY + 1e-9);
    }
  });
});
