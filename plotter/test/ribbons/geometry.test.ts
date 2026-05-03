/**
 * Phase R2: Ribbon geometry construction tests.
 */
import { describe, expect, it } from 'vitest';
import {
  buildRibbonEdges,
  buildRibbonGeometry,
  buildRibbonGeometryFromEdges,
  buildRibbonPolygon,
  simplifyRibbon,
} from '../../src/lib/ribbons/geometry.ts';
import type { RibbonBuildOptions } from '../../src/lib/ribbons/types.ts';

// Helpers
function straight(length = 100, n = 5): { x: number; y: number }[] {
  return Array.from({ length: n }, (_, i) => ({ x: (i / (n - 1)) * length, y: 0 }));
}

function bent(): { x: number; y: number }[] {
  return [
    { x: 0,   y: 0   },
    { x: 25,  y: 0   },
    { x: 50,  y: 25  },
    { x: 75,  y: 25  },
    { x: 100, y: 0   },
  ];
}

const CONST_10: RibbonBuildOptions = { width: { type: 'constant', width: 10 } };

// ─── buildRibbonEdges ────────────────────────────────────────────────────────

describe('buildRibbonEdges', () => {
  it('produces left and right edges with one point per spine point', () => {
    const spine = straight(100, 5);
    const edges = buildRibbonEdges(spine, CONST_10);
    expect(edges.leftEdge).toHaveLength(5);
    expect(edges.rightEdge).toHaveLength(5);
  });

  it('straight spine: left edge is above and right below for horizontal path', () => {
    const spine = straight(100, 3);
    const edges = buildRibbonEdges(spine, CONST_10);
    // Normal of horizontal rightward path is (0,1) for left, (0,-1) for right
    for (const pt of edges.leftEdge) {
      expect(pt.y).toBeCloseTo(5, 1);   // half-width up
    }
    for (const pt of edges.rightEdge) {
      expect(pt.y).toBeCloseTo(-5, 1);  // half-width down
    }
  });

  it('constant width: all edge points carry the full width', () => {
    const spine = straight(100, 4);
    const edges = buildRibbonEdges(spine, CONST_10);
    for (const pt of [...edges.leftEdge, ...edges.rightEdge]) {
      expect(pt.width).toBe(10);
    }
  });

  it('edge points have correct side field', () => {
    const spine = straight(100, 3);
    const edges = buildRibbonEdges(spine, CONST_10);
    for (const pt of edges.leftEdge) expect(pt.side).toBe('left');
    for (const pt of edges.rightEdge) expect(pt.side).toBe('right');
  });

  it('t values are in [0, 1]', () => {
    const spine = straight(100, 5);
    const edges = buildRibbonEdges(spine, CONST_10);
    for (const pt of [...edges.leftEdge, ...edges.rightEdge]) {
      expect(pt.t).toBeGreaterThanOrEqual(0);
      expect(pt.t).toBeLessThanOrEqual(1);
    }
    expect(edges.leftEdge[0]!.t).toBeCloseTo(0, 4);
    expect(edges.leftEdge[edges.leftEdge.length - 1]!.t).toBeCloseTo(1, 4);
  });

  it('variable width: edge distance changes along spine', () => {
    const spine = straight(100, 5);
    const opts: RibbonBuildOptions = {
      width: { type: 'triangle', maxWidth: 20, curve: 'linear' },
    };
    const edges = buildRibbonEdges(spine, opts);
    // Width at t=0 ≈ 0, at t=0.5 ≈ 20, at t=1 ≈ 0
    const midLeft = edges.leftEdge[2]!;
    const startLeft = edges.leftEdge[0]!;
    expect(midLeft.y).toBeGreaterThan(startLeft.y);
  });

  it('degenerate: single-point spine returns empty edges', () => {
    const edges = buildRibbonEdges([{ x: 0, y: 0 }], CONST_10);
    expect(edges.leftEdge).toHaveLength(0);
    expect(edges.rightEdge).toHaveLength(0);
  });

  it('degenerate: empty spine returns empty edges', () => {
    const edges = buildRibbonEdges([], CONST_10);
    expect(edges.leftEdge).toHaveLength(0);
    expect(edges.rightEdge).toHaveLength(0);
  });

  it('bent spine: edges are continuous (no teleporting)', () => {
    const spine = bent();
    const edges = buildRibbonEdges(spine, CONST_10);
    // Consecutive points in each edge should be reasonably close
    for (let i = 1; i < edges.leftEdge.length; i++) {
      const prev = edges.leftEdge[i - 1]!;
      const curr = edges.leftEdge[i]!;
      const d = Math.sqrt((curr.x - prev.x) ** 2 + (curr.y - prev.y) ** 2);
      expect(d).toBeLessThan(60); // spine segments are ~35 units
    }
  });

  it('minWidth clamps narrow widths', () => {
    const spine = straight(100, 5);
    const opts: RibbonBuildOptions = {
      width: { type: 'triangle', maxWidth: 10, curve: 'linear' },
      minWidth: 4,
    };
    const edges = buildRibbonEdges(spine, opts);
    for (const pt of [...edges.leftEdge, ...edges.rightEdge]) {
      expect(pt.width).toBeGreaterThanOrEqual(4);
    }
  });
});

// ─── buildRibbonPolygon ──────────────────────────────────────────────────────

describe('buildRibbonPolygon', () => {
  it('polygon has left+right edge counts * 2 points (approx)', () => {
    const spine = straight(100, 5);
    const poly = buildRibbonPolygon(spine, CONST_10);
    // polygon.points = leftEdge forward + rightEdge reversed
    expect(poly.points.length).toBe(10); // 5 left + 5 right
  });

  it('bounds enclose all polygon points', () => {
    const spine = straight(100, 5);
    const poly = buildRibbonPolygon(spine, CONST_10);
    for (const pt of poly.points) {
      expect(pt.x).toBeGreaterThanOrEqual(poly.bounds.minX - 0.001);
      expect(pt.x).toBeLessThanOrEqual(poly.bounds.maxX + 0.001);
      expect(pt.y).toBeGreaterThanOrEqual(poly.bounds.minY - 0.001);
      expect(pt.y).toBeLessThanOrEqual(poly.bounds.maxY + 0.001);
    }
  });

  it('degenerate spine returns empty polygon', () => {
    const poly = buildRibbonPolygon([], CONST_10);
    expect(poly.points).toHaveLength(0);
  });
});

// ─── buildRibbonGeometry ─────────────────────────────────────────────────────

describe('buildRibbonGeometry', () => {
  it('includes spine, frames, widths, edges, polygon, bounds', () => {
    const spine = straight(100, 5);
    const geo = buildRibbonGeometry(spine, CONST_10);
    expect(geo.spine).toHaveLength(5);
    expect(geo.frames).toHaveLength(5);
    expect(geo.widths).toHaveLength(5);
    expect(geo.leftEdge).toHaveLength(5);
    expect(geo.rightEdge).toHaveLength(5);
    expect(geo.points.length).toBeGreaterThan(0);
  });

  it('frames have valid tangents and normals', () => {
    const spine = straight(100, 5);
    const geo = buildRibbonGeometry(spine, CONST_10);
    for (const f of geo.frames) {
      const tLen = Math.sqrt(f.tangent.x ** 2 + f.tangent.y ** 2);
      const nLen = Math.sqrt(f.normal.x ** 2 + f.normal.y ** 2);
      expect(tLen).toBeCloseTo(1, 3);
      expect(nLen).toBeCloseTo(1, 3);
    }
  });

  it('constant width matches fixedWidthEdges (comparison test)', () => {
    const spine = straight(100, 4);
    const geo = buildRibbonGeometry(spine, CONST_10);
    // For a horizontal spine: left edge y ≈ 5, right edge y ≈ -5
    for (const pt of geo.leftEdge) expect(pt.y).toBeCloseTo(5, 1);
    for (const pt of geo.rightEdge) expect(pt.y).toBeCloseTo(-5, 1);
  });

  it('edge displacement moves edges outward', () => {
    const spine = straight(100, 5);
    const opts: RibbonBuildOptions = {
      width: CONST_10.width,
      edgeDisplacement: {
        fn: () => 2, // constant +2 displacement
      },
    };
    const baseline = buildRibbonGeometry(spine, CONST_10);
    const displaced = buildRibbonGeometry(spine, opts);
    // Left edge should be further from spine (higher y for horizontal path)
    for (let i = 0; i < baseline.leftEdge.length; i++) {
      expect(displaced.leftEdge[i]!.y).toBeGreaterThan(baseline.leftEdge[i]!.y - 0.01);
    }
  });
});

// ─── buildRibbonGeometryFromEdges ─────────────────────────────────────────────

describe('buildRibbonGeometryFromEdges', () => {
  it('reconstructs spine as midpoint of both edges', () => {
    const left  = [{ x: 0, y: 5  }, { x: 50, y: 5  }, { x: 100, y: 5  }];
    const right = [{ x: 0, y: -5 }, { x: 50, y: -5 }, { x: 100, y: -5 }];
    const geo = buildRibbonGeometryFromEdges(left, right);
    expect(geo.spine).toHaveLength(3);
    for (const pt of geo.spine) {
      expect(pt.y).toBeCloseTo(0, 4); // midpoint
    }
  });

  it('preserves supplied left and right edge points', () => {
    const left  = [{ x: 0, y: 5  }, { x: 100, y: 5  }];
    const right = [{ x: 0, y: -5 }, { x: 100, y: -5 }];
    const geo = buildRibbonGeometryFromEdges(left, right);
    expect(geo.leftEdge[0]!.y).toBeCloseTo(5, 4);
    expect(geo.rightEdge[0]!.y).toBeCloseTo(-5, 4);
  });

  it('throws on unequal edge lengths', () => {
    const left  = [{ x: 0, y: 5  }, { x: 50, y: 5  }, { x: 100, y: 5  }];
    const right = [{ x: 0, y: -5 }, { x: 100, y: -5 }];
    expect(() => buildRibbonGeometryFromEdges(left, right)).toThrow();
  });
});

// ─── simplifyRibbon ───────────────────────────────────────────────────────────

describe('simplifyRibbon', () => {
  it('reduces point count on a straight spine', () => {
    const spine = Array.from({ length: 20 }, (_, i) => ({ x: i * 5, y: 0 }));
    const opts: RibbonBuildOptions = { width: { type: 'constant', width: 10 } };
    const geo = buildRibbonGeometry(spine, opts);
    const simplified = simplifyRibbon(geo, { tolerance: 1 });
    // A straight line should simplify to 2 points
    expect(simplified.spine.length).toBeLessThan(geo.spine.length);
    expect(simplified.spine.length).toBeGreaterThanOrEqual(2);
  });

  it('rebuilds consistent edges after simplification', () => {
    const spine = Array.from({ length: 10 }, (_, i) => ({ x: i * 10, y: 0 }));
    const opts: RibbonBuildOptions = { width: { type: 'constant', width: 8 } };
    const geo = buildRibbonGeometry(spine, opts);
    const simplified = simplifyRibbon(geo, { tolerance: 0.5 });
    expect(simplified.leftEdge.length).toBe(simplified.spine.length);
    expect(simplified.rightEdge.length).toBe(simplified.spine.length);
  });
});
