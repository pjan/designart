import { describe, expect, it } from 'vitest';
import { buildRibbonGeometry } from '../../src/lib/ribbons/geometry.ts';
import { buildRibbonChunks } from '../../src/lib/ribbons/chunks.ts';
import { ribbonDots } from '../../src/lib/ribbons/dots.ts';

describe('ribbonDots', () => {
  it('places oriented dots along ribbon chunks', () => {
    const spine = [{ x: 0, y: 0 }, { x: 20, y: 0 }, { x: 40, y: 0 }];
    const ribbon = buildRibbonGeometry(spine, { width: { type: 'constant', width: 10 } });
    const chunks = buildRibbonChunks(ribbon, [{ startIdx: 0, endIdx: 2, role: 'base' }]);
    const dots = ribbonDots(spine, chunks, { spacing: 10, radiusFromWidth: 0.25 });

    expect(dots.length).toBeGreaterThan(0);
    expect(dots[0]!.radius).toBeCloseTo(2.5);
    expect(dots[0]!.tangent.x).toBeCloseTo(1);
    expect(dots[0]!.normal.y).toBeCloseTo(1);
  });

  it('uses explicit radius when provided', () => {
    const spine = [{ x: 0, y: 0 }, { x: 20, y: 0 }];
    const ribbon = buildRibbonGeometry(spine, { width: { type: 'constant', width: 10 } });
    const chunks = buildRibbonChunks(ribbon, [{ startIdx: 0, endIdx: 1, role: 'base' }]);
    const dots = ribbonDots(spine, chunks, { spacing: 5, radius: 3, radiusFromWidth: 0.1 });

    expect(dots[0]!.radius).toBe(3);
  });
});
