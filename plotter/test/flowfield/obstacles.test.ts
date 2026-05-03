/**
 * Obstacle module tests — TDD for obstacles.ts
 */
import { describe, expect, it } from 'vitest';
import { buildLayeredFn } from '../../src/lib/flowfield/compose.ts';
import { obstacleFromShape } from '../../src/lib/flowfield/obstacles.ts';
import { sdfCircle, sdfEllipse, sdfPolygon, type Shape2D } from '../../src/lib/geometry';
import { createDefaultLayer } from '../../src/lib/flowfield/layers.ts';
import type { FieldEvalContext } from '../../src/lib/flowfield/evaluate.ts';
import { scalarFieldFromSampler } from '../../src/lib/scalarfield';

// ─── Helpers ─────────────────────────────────────────────────────────────────

const CTX: FieldEvalContext = {
  canvasW: 1500,
  canvasH: 2000,
  scalar: scalarFieldFromSampler(
    () => 0.5,
    { kind: 'noise', rangeKind: 'unit', label: 'constant test scalar' },
  ),
  dist: (x1, y1, x2, y2) => Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2),
};

// ─── sdfCircle ───────────────────────────────────────────────────────────────

describe('sdfCircle', () => {
  const f = sdfCircle({ type: 'circle', center: { x: 100, y: 200 }, radius: 50 });

  it('returns -r at the centre', () => {
    expect(f(100, 200)).toBeCloseTo(-50, 4);
  });

  it('returns 0 on the surface', () => {
    expect(f(150, 200)).toBeCloseTo(0, 4);
    expect(f(100, 250)).toBeCloseTo(0, 4);
    expect(f(50,  200)).toBeCloseTo(0, 4);
  });

  it('returns positive outside', () => {
    expect(f(200, 200)).toBeCloseTo(50, 4);
    expect(f(100, 300)).toBeCloseTo(50, 4);
  });

  it('is symmetric around centre', () => {
    expect(f(130, 200)).toBeCloseTo(f(70, 200), 4);
    expect(f(100, 230)).toBeCloseTo(f(100, 170), 4);
  });
});

// ─── sdfEllipse ──────────────────────────────────────────────────────────────

describe('sdfEllipse', () => {
  const cx = 200, cy = 300, rx = 80, ry = 40;
  const f = sdfEllipse({ type: 'ellipse', center: { x: cx, y: cy }, rx, ry });

  it('returns negative at the centre', () => {
    expect(f(cx, cy)).toBeLessThan(0);
  });

  it('returns ~0 on the x-axis surface', () => {
    expect(f(cx + rx, cy)).toBeCloseTo(0, 2);
    expect(f(cx - rx, cy)).toBeCloseTo(0, 2);
  });

  it('returns ~0 on the y-axis surface', () => {
    expect(f(cx, cy + ry)).toBeCloseTo(0, 2);
    expect(f(cx, cy - ry)).toBeCloseTo(0, 2);
  });

  it('returns positive outside', () => {
    expect(f(cx + rx + 10, cy)).toBeGreaterThan(0);
    expect(f(cx, cy + ry + 10)).toBeGreaterThan(0);
  });

  it('degeneracy: rx ≈ ry falls back to circle-like behaviour', () => {
    const g = sdfEllipse({ type: 'ellipse', center: { x: 0, y: 0 }, rx: 50, ry: 50.001 });
    expect(g(0, 0)).toBeLessThan(0);
    expect(g(50, 0)).toBeCloseTo(0, 1);
  });

  it('rotated ellipse: point along rotation axis is on surface', () => {
    const angle = Math.PI / 4;
    const h = sdfEllipse({ type: 'ellipse', center: { x: 0, y: 0 }, rx: 80, ry: 40, rotation: angle });
    // Along the rotated major axis at distance rx
    const px = Math.cos(angle) * rx;
    const py = Math.sin(angle) * rx;
    expect(h(px, py)).toBeCloseTo(0, 1);
  });
});

// ─── sdfPolygon ──────────────────────────────────────────────────────────────

describe('sdfPolygon — convex square', () => {
  // CCW unit square centred at origin, side 100
  const square = [
    { x: -50, y: -50 },
    { x:  50, y: -50 },
    { x:  50, y:  50 },
    { x: -50, y:  50 },
  ];
  const f = sdfPolygon({ type: 'polygon', points: square });

  it('returns negative inside', () => {
    expect(f(0, 0)).toBeLessThan(0);
    expect(f(10, 20)).toBeLessThan(0);
  });

  it('returns 0 on edge midpoints', () => {
    expect(f(50, 0)).toBeCloseTo(0, 4);
    expect(f(-50, 0)).toBeCloseTo(0, 4);
    expect(f(0, 50)).toBeCloseTo(0, 4);
  });

  it('returns positive outside', () => {
    expect(f(60, 0)).toBeCloseTo(10, 3);
    expect(f(0, 70)).toBeCloseTo(20, 3);
  });

  it('distance at centre = inradius (half side = 50)', () => {
    expect(f(0, 0)).toBeCloseTo(-50, 3);
  });
});

describe('sdfPolygon — concave L-shape', () => {
  // L-shape: outer 100×100, notch cut from top-right
  // CCW winding
  const lShape = [
    { x:   0, y:   0 },
    { x: 100, y:   0 },
    { x: 100, y:  50 },
    { x:  50, y:  50 },
    { x:  50, y: 100 },
    { x:   0, y: 100 },
  ];
  const f = sdfPolygon({ type: 'polygon', points: lShape });

  it('returns negative inside the L body', () => {
    expect(f(25, 25)).toBeLessThan(0);   // lower-left block
    expect(f(25, 75)).toBeLessThan(0);   // upper-left block
    expect(f(75, 25)).toBeLessThan(0);   // lower-right block
  });

  it('returns positive in the notch (outside the L)', () => {
    expect(f(75, 75)).toBeGreaterThan(0);
  });

  it('returns positive outside the bounding box', () => {
    expect(f(-10, 50)).toBeGreaterThan(0);
    expect(f(110, 50)).toBeGreaterThan(0);
  });
});

describe('sdfPolygon — rounded corners', () => {
  const square = [
    { x: -50, y: -50 },
    { x:  50, y: -50 },
    { x:  50, y:  50 },
    { x: -50, y:  50 },
  ];
  const sharp = sdfPolygon({ type: 'polygon', points: square });
  const rounded = sdfPolygon({ type: 'polygon', points: square, cornerRadius: 10 });

  it('rounded SDF at corner is smaller (inward offset)', () => {
    // At the sharp corner (50,50), sharp SDF ≈ 0; rounded ≈ -10 (inset)
    expect(rounded(50, 50)).toBeLessThan(sharp(50, 50));
  });

  it('rounded SDF is smaller than sharp everywhere (inward offset)', () => {
    // cornerRadius subtracts uniformly — rounded SDF is always smaller than sharp
    expect(rounded(50, 0)).toBeLessThan(sharp(50, 0));     // edge midpoint
    expect(rounded(0, 0)).toBeLessThan(sharp(0, 0));       // interior
    expect(rounded(60, 0)).toBeLessThan(sharp(60, 0));     // exterior
  });
});

// ─── obstacleFromShape ───────────────────────────────────────────────────────

describe('obstacleFromShape — circle', () => {
  const shape: Shape2D = { type: 'circle', center: { x: 100, y: 200 }, radius: 50 };
  const obs = obstacleFromShape(shape);

  it('centroid = centre', () => {
    expect(obs.centroid.x).toBeCloseTo(100, 4);
    expect(obs.centroid.y).toBeCloseTo(200, 4);
  });

  it('boundingRadius = r', () => {
    expect(obs.boundingRadius).toBeCloseTo(50, 4);
  });

  it('sdf matches sdfCircle', () => {
    const ref = sdfCircle(shape);
    expect(obs.sdf(100, 200)).toBeCloseTo(ref(100, 200), 4);
    expect(obs.sdf(150, 200)).toBeCloseTo(ref(150, 200), 4);
    expect(obs.sdf(200, 200)).toBeCloseTo(ref(200, 200), 4);
  });

  it('defaults: hardness=0.8, spin=0, influenceDistance=r*0.5', () => {
    expect(obs.hardness).toBeCloseTo(0.8, 4);
    expect(obs.spin).toBeCloseTo(0, 4);
    expect(obs.influenceDistance).toBeCloseTo(25, 4);
  });

  it('custom influenceDistance overrides default', () => {
    const o2 = obstacleFromShape(shape, { influenceDistance: 100 });
    expect(o2.influenceDistance).toBeCloseTo(100, 4);
  });
});

describe('obstacleFromShape — polygon', () => {
  const square: Shape2D = {
    type: 'polygon',
    points: [
      { x: 0,   y: 0   },
      { x: 100, y: 0   },
      { x: 100, y: 100 },
      { x: 0,   y: 100 },
    ],
  };
  const obs = obstacleFromShape(square);

  it('centroid ≈ geometric centre', () => {
    expect(obs.centroid.x).toBeCloseTo(50, 1);
    expect(obs.centroid.y).toBeCloseTo(50, 1);
  });

  it('boundingRadius ≈ half diagonal', () => {
    // max vertex distance from centroid (50,50) to (0,0) = sqrt(5000) ≈ 70.7
    expect(obs.boundingRadius).toBeCloseTo(Math.sqrt(50 * 50 + 50 * 50), 1);
  });
});

// ─── buildLayeredFn with obstacles ───────────────────────────────────────────

describe('buildLayeredFn — no obstacles', () => {
  it('without obstacles arg: identical to plain field', () => {
    const layers = [{ ...createDefaultLayer('constant'), angle: 1.0, weight: 1 }];
    const fn = buildLayeredFn(layers, CTX);
    const sample = fn(300, 400);
    expect(sample.angle).toBeCloseTo(1.0, 4);
    expect(sample.speed).toBeCloseTo(1.0, 4);
  });
});

describe('buildLayeredFn — with obstacles', () => {
  // Constant field pointing right (angle=0)
  const layers = [{ ...createDefaultLayer('constant'), angle: 0, weight: 1 }];

  const circleObs = obstacleFromShape(
    { type: 'circle', center: { x: 500, y: 500 }, radius: 100 },
    { hardness: 1.0, spin: 0, influenceDistance: 150 },
  );

  it('far from obstacle: sample matches base field', () => {
    const fn = buildLayeredFn(layers, CTX, [circleObs]);
    const sample = fn(0, 0);  // far from obstacle at (500,500)
    expect(sample.angle).toBeCloseTo(0, 3);
    expect(sample.speed).toBeCloseTo(1.0, 3);
  });

  it('inside obstacle: speed = 0', () => {
    const fn = buildLayeredFn(layers, CTX, [circleObs]);
    const sample = fn(500, 500);  // centre of circle
    expect(sample.speed).toBeCloseTo(0, 4);
  });

  it('on obstacle surface (hardness=1): inward normal component removed', () => {
    const fn = buildLayeredFn(layers, CTX, [circleObs]);
    // Sample just outside the top of the circle: (500, 602)
    // Normal points up = (0,1); base flow = (1,0) pointing right
    // dot(base, normal) = 0 → no deflection (flow is already tangent)
    // Use a point where flow IS heading into the obstacle:
    // At (450, 602): normal ≈ (-0.44, 0.90); base (1,0) has dot ≈ -0.44 → heading in
    const sample = fn(450, 602);
    // Normal direction at (450,602) relative to centre (500,500)
    const nx = (450 - 500);
    const ny = (602 - 500);
    const nmag = Math.sqrt(nx * nx + ny * ny);
    const nnx = nx / nmag, nny = ny / nmag;
    const vx = Math.cos(sample.angle);
    const vy = Math.sin(sample.angle);
    const dot = vx * nnx + vy * nny;
    // With hardness=1 the inward normal component should be significantly reduced
    // (base dot was ≈ -0.44; after deflection should be closer to 0)
    const baseDot = 1 * nnx + 0 * nny;  // base field (1,0) dot with normal
    expect(dot).toBeGreaterThan(baseDot);  // deflected dot > base dot (less negative)
  });

  it('hardness=0: field barely deflected at surface', () => {
    const softObs = obstacleFromShape(
      { type: 'circle', center: { x: 500, y: 500 }, radius: 100 },
      { hardness: 0, spin: 0, influenceDistance: 150 },
    );
    const fn = buildLayeredFn(layers, CTX, [softObs]);
    const sample = fn(602, 500);
    // With hardness=0, no normal removal, angle should stay close to base (0)
    expect(sample.angle).toBeCloseTo(0, 1);
  });

  it('spin≠0: counter-rotating eddies — front face curls flow on each flank', () => {
    // Base flow = (1,0) rightward. Circle at (500,500), r=100.
    // The spin effect is driven by normalDotFlow = dot(baseFlow, outwardNormal).
    // Front face (602, 500): normal=(1,0), normalDotFlow=1 → max effect
    // Side face (500, 602): normal=(0,1), normalDotFlow=0 → no spin at equator
    // Back face (398, 500): normal=(-1,0), normalDotFlow=-1 → opposite effect to front
    const spinObs = obstacleFromShape(
      { type: 'circle', center: { x: 500, y: 500 }, radius: 100 },
      { hardness: 0, spin: 2.0, influenceDistance: 150 },
    );
    const fnSpin = buildLayeredFn(layers, CTX, [spinObs]);
    const fnBase = buildLayeredFn(layers, CTX);

    const frontSpin = fnSpin(602, 500);
    const backSpin  = fnSpin(398, 500);
    const baseAngle = fnBase(500, 500).angle;  // ≈ 0 (constant rightward field)

    // Front and back faces should both differ from base
    expect(frontSpin.angle).not.toBeCloseTo(baseAngle, 2);
    expect(backSpin.angle).not.toBeCloseTo(baseAngle, 2);
    // Front and back should deflect in opposite directions (counter-rotating)
    expect(Math.sign(frontSpin.angle)).not.toEqual(Math.sign(backSpin.angle));
  });

  it('two non-overlapping obstacles: both applied independently', () => {
    const obs1 = obstacleFromShape(
      { type: 'circle', center: { x: 200, y: 200 }, radius: 50 },
      { hardness: 1.0, influenceDistance: 75 },
    );
    const obs2 = obstacleFromShape(
      { type: 'circle', center: { x: 800, y: 800 }, radius: 50 },
      { hardness: 1.0, influenceDistance: 75 },
    );
    const fn = buildLayeredFn(layers, CTX, [obs1, obs2]);
    // Point inside obs1 → speed=0 even though obs2 is far away
    expect(fn(200, 200).speed).toBeCloseTo(0, 4);
    // Point inside obs2 → speed=0 even though obs1 is far away
    expect(fn(800, 800).speed).toBeCloseTo(0, 4);
    // Point far from both → base field preserved
    expect(fn(500, 500).angle).toBeCloseTo(0, 2);
  });

  it('inside one obstacle, outside another: speed=0 (anyInside wins)', () => {
    const obs1 = obstacleFromShape({ type: 'circle', center: { x: 300, y: 300 }, radius: 80 });
    const obs2 = obstacleFromShape({ type: 'circle', center: { x: 700, y: 700 }, radius: 80 });
    const fn = buildLayeredFn(layers, CTX, [obs1, obs2]);
    // Inside obs1, outside obs2 → speed must be 0
    expect(fn(300, 300).speed).toBeCloseTo(0, 4);
  });
});
