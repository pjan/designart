/**
 * Phase 0 + Phase 1: Flow field evaluation tests
 *
 * These tests define the expected contract for evaluatePreparedLayer / buildLayeredFn /
 * buildField / sampleField / fieldDivergence.
 *
 * Noise-free types: exact values (computed analytically from the formulas).
 * Noise-dependent types: constant mock noise (()=>0.5) gives deterministic output.
 */
import { describe, expect, it } from 'vitest';
import {
  evaluatePreparedLayer,
  prepareFieldLayers,
  buildField,
  sampleField,
  fieldDivergence,
  type FieldEvalContext,
  type FieldSample,
} from '../../src/lib/flowfield/evaluate.ts';
import { buildLayeredFn } from '../../src/lib/flowfield/compose.ts';
import { createDefaultLayer } from '../../src/lib/flowfield/layers.ts';
import { scalarFieldFromSampler } from '../../src/lib/scalarfield';

// ─── Test helpers ────────────────────────────────────────────────────────────

const CW = 1500;
const CH = 2000;

/** Constant noise — makes noise-dependent field outputs deterministic. */
const CTX: FieldEvalContext = {
  canvasW: CW,
  canvasH: CH,
  scalar: scalarFieldFromSampler(
    () => 0.5,
    { kind: 'noise', rangeKind: 'unit', label: 'constant test scalar' },
  ),
  dist: (x1, y1, x2, y2) => Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2),
};

function layer(
  type: Parameters<typeof createDefaultLayer>[0],
  overrides: Partial<ReturnType<typeof createDefaultLayer>> = {},
) {
  return { ...createDefaultLayer(type), ...overrides };
}

function sampleLayer(
  l: ReturnType<typeof layer>,
  x: number,
  y: number,
  ctx: FieldEvalContext = CTX,
): FieldSample {
  const prepared = prepareFieldLayers([l], ctx).layers[0];
  if (!prepared) throw new Error('Expected one prepared layer');
  return evaluatePreparedLayer(prepared, x, y, ctx);
}

function expectAngle(sample: FieldSample, expected: number, precision = 4): void {
  expect(sample.angle).toBeCloseTo(expected, precision);
}

function expectSample(
  sample: FieldSample,
  expectedAngle: number,
  expectedSpeed = 1.0,
  precision = 4,
): void {
  expect(sample.angle).toBeCloseTo(expectedAngle, precision);
  expect(sample.speed).toBeCloseTo(expectedSpeed, precision);
}

// ─── constant ────────────────────────────────────────────────────────────────

describe('evaluatePreparedLayer: constant', () => {
  it('returns the configured angle unchanged at all points', () => {
    const l = layer('constant', { angle: 1.5 });
    expectSample(sampleLayer(l, 0, 0, CTX), 1.5);
    expectSample(sampleLayer(l, 750, 1000, CTX), 1.5);
    expectSample(sampleLayer(l, 1500, 2000, CTX), 1.5);
  });

  it('angle=0 produces angle 0', () => {
    const l = layer('constant', { angle: 0 });
    expectSample(sampleLayer(l, 300, 400, CTX), 0);
  });
});

// ─── vortex ──────────────────────────────────────────────────────────────────

describe('evaluatePreparedLayer: vortex', () => {
  // cx = 0.5*1500 = 750, cy = 0.5*2000 = 1000
  const l = layer('vortex', { centerX: 0.5, centerY: 0.5 });

  it('at (1500, 1000): pure horizontal offset → angle = PI/2', () => {
    // atan2(1000-1000, 1500-750) + PI/2 = atan2(0, 750) + PI/2 = 0 + PI/2
    expectAngle(sampleLayer(l, 1500, 1000, CTX), Math.PI / 2);
  });

  it('at (750, 2000): pure vertical offset → angle = PI', () => {
    // atan2(2000-1000, 750-750) + PI/2 = PI/2 + PI/2 = PI
    expectAngle(sampleLayer(l, 750, 2000, CTX), Math.PI);
  });

  it('at (750, 0): below center → angle = -PI/2 + PI/2 = 0 or wraps correctly', () => {
    // atan2(0-1000, 750-750) = atan2(-1000, 0) = -PI/2
    // angle = -PI/2 + PI/2 = 0
    expectAngle(sampleLayer(l, 750, 0, CTX), 0);
  });

  it('speed is 1.0 (Phase 1; Phase 2 will add variable speed)', () => {
    expect(sampleLayer(l, 1500, 1000, CTX).speed).toBeCloseTo(1.0, 4);
  });
});

// ─── spiral ──────────────────────────────────────────────────────────────────

describe('evaluatePreparedLayer: spiral', () => {
  const l = layer('spiral', { centerX: 0.5, centerY: 0.5, spiralRamp: 0.001 });

  it('at (1500, 1000): vortex angle + ramp', () => {
    // atan2(0, 750) + PI/2 + dist(1500,1000,750,1000)*0.001
    // = 0 + PI/2 + 750*0.001 = PI/2 + 0.75
    expectAngle(sampleLayer(l, 1500, 1000, CTX), Math.PI / 2 + 0.75);
  });

  it('at center: dist = 0, same as vortex', () => {
    // atan2(0, 0) + PI/2 + 0 = PI/2
    expectAngle(sampleLayer(l, 750, 1000, CTX), Math.PI / 2);
  });
});

// ─── sinusoidal ──────────────────────────────────────────────────────────────

describe('evaluatePreparedLayer: sinusoidal', () => {
  const l = layer('sinusoidal', { frequency: 0.001, phaseOffset: 0 });
  // freq = 0.001 * 10 = 0.01

  it('at (0, 0): sin(0) and cos(0) → atan2(0, 1) = 0', () => {
    expectAngle(sampleLayer(l, 0, 0, CTX), 0);
  });

  it('at (300, 400): computed analytically', () => {
    // sin(300*0.01+0) = sin(3) ≈ 0.14112
    // cos(400*0.01*0.8) = cos(3.2) ≈ -0.99829
    // atan2(0.14112, -0.99829) ≈ 3.0014
    const expected = Math.atan2(Math.sin(3), Math.cos(3.2));
    expectAngle(sampleLayer(l, 300, 400, CTX), expected);
  });
});

// ─── dipole ──────────────────────────────────────────────────────────────────

describe('evaluatePreparedLayer: dipole', () => {
  const l = layer('dipole', {
    centerX: 0.5,
    centerY: 0.5,
    centerX2: 0.67,
    centerY2: 0.5,
  });
  // p1 = (750, 1000), p2 = (1005, 1000)

  it('at (750, 1000) coincides with pole 1 → flows toward pole 2 (angle ≈ 0)', () => {
    // r1=0, 1/(r1+1)=1, a1=atan2(0,0)=0
    // vx = cos(0)/1 - cos(PI)/256 ≈ 1 + 1/256 ≈ 1.004
    // vy = 0
    // angle = atan2(0, 1.004) = 0
    expectAngle(sampleLayer(l, 750, 1000, CTX), 0, 3);
  });

  it('produces a finite angle at an arbitrary off-center point', () => {
    const sample = sampleLayer(l, 300, 400, CTX);
    expect(isFinite(sample.angle)).toBe(true);
  });

  it('angle is antisymmetric across the dipole axis', () => {
    // Points above and below the midpoint at the same perpendicular offset
    // should produce mirrored angles.
    const above = sampleLayer(l, 877, 700, CTX);   // midpoint x≈877, above
    const below = sampleLayer(l, 877, 1300, CTX);  // same x, below
    // vy of one should be the negative of the other (by symmetry)
    expect(above.angle).toBeCloseTo(-below.angle, 3);
  });
});

// ─── streamFunction ──────────────────────────────────────────────────────────

describe('evaluatePreparedLayer: streamFunction', () => {
  const l = layer('streamFunction', { noiseScale: 0.001 });

  it('at (300, 400): computed analytically', () => {
    const s = 0.001;
    const vx = -Math.sin(300 * s) * Math.sin(400 * s); // -sin(0.3)*sin(0.4)
    const vy = -Math.cos(300 * s) * Math.cos(400 * s); // -cos(0.3)*cos(0.4)
    const expected = Math.atan2(vy, vx);
    expectAngle(sampleLayer(l, 300, 400, CTX), expected);
  });

  it('at near-zero point returns 0 (singularity guard)', () => {
    // Both vx and vy near zero when s→0 or at exact multiples
    // At (0, 0): vx = -sin(0)*sin(0) = 0, vy = -cos(0)*cos(0) = -1
    // vy = -1 is not near-zero, so angle = atan2(-1, 0) = -PI/2
    expectAngle(sampleLayer(l, 0, 0, CTX), -Math.PI / 2);
  });
});

// ─── ridged ──────────────────────────────────────────────────────────────────

describe('evaluatePreparedLayer: ridged', () => {
  it('with constant noise=0.5 and angleMultiplier=1: ridge=1, angle=PI', () => {
    // ridge = 1 - |0.5*2 - 1| = 1 - 0 = 1
    // angle = 1 * PI * 1 = PI
    const l = layer('ridged', { noiseScale: 0.001, angleMultiplier: 1.0 });
    expectAngle(sampleLayer(l, 300, 400, CTX), Math.PI);
  });

  it('with constant noise=0.5 and angleMultiplier=2: angle=2*PI', () => {
    const l = layer('ridged', { noiseScale: 0.001, angleMultiplier: 2.0 });
    expectAngle(sampleLayer(l, 300, 400, CTX), 2 * Math.PI);
  });
});

// ─── cylinder ────────────────────────────────────────────────────────────────

describe('evaluatePreparedLayer: cylinder', () => {
  const l = layer('cylinder', { centerX: 0.5, centerY: 0.5, obstacleRadius: 0.15 });
  // cx=750, cy=1000, R=225, R²=50625

  it('far to the right: flow approaches horizontal (angle ≈ 0)', () => {
    // dx=750, dy=0, r²=562500 >> R²*1.02
    // vx ≈ 0.91, vy=0 → angle=0
    expectAngle(sampleLayer(l, 1500, 1000, CTX), 0, 3);
  });

  it('inside the obstacle: rotates tangentially', () => {
    // Point at center of obstacle (exactly at cx, cy)
    // r²=0 < R²*1.02, so returns atan2(0,0)+PI/2 = PI/2
    expectAngle(sampleLayer(l, 750, 1000, CTX), Math.PI / 2);
  });

  it('far above center: flow still mostly horizontal, slight vertical component', () => {
    const sample = sampleLayer(l, 750, 2000, CTX);
    expect(isFinite(sample.angle)).toBe(true);
  });
});

// ─── beltrami ────────────────────────────────────────────────────────────────

describe('evaluatePreparedLayer: beltrami', () => {
  const l = layer('beltrami', { noiseScale: 0.001, angleMultiplier: 1.0 });

  it('at (0, 0): vx=1, vy=1 → angle = PI/4', () => {
    // vx = cos(0) + 1*sin(0) = 1
    // vy = 1*sin(0) + 1*cos(0) = 1
    // angle = atan2(1, 1) = PI/4
    expectAngle(sampleLayer(l, 0, 0, CTX), Math.PI / 4);
  });

  it('at (300, 400): computed analytically', () => {
    const s = 0.001;
    const B = 1.0;
    const vx = Math.cos(300 * s) + B * Math.sin(400 * s);
    const vy = B * Math.sin(300 * s) + B * Math.cos(400 * s);
    const expected = Math.atan2(vy, vx);
    expectAngle(sampleLayer(l, 300, 400, CTX), expected);
  });
});

// ─── perlin ──────────────────────────────────────────────────────────────────

describe('evaluatePreparedLayer: perlin', () => {
  it('with constant noise=0.5, angleMultiplier=2: angle = PI', () => {
    // noise(x,y) = 0.5 → angle = 0.5 * PI * 2 = PI
    const l = layer('perlin', { noiseScale: 0.001, angleMultiplier: 2.0 });
    expectAngle(sampleLayer(l, 300, 400, CTX), Math.PI);
    expectAngle(sampleLayer(l, 0, 0, CTX), Math.PI);
  });

  it('angle is proportional to noise value × PI × angleMultiplier', () => {
    // With different angleMultipliers, angle scales linearly
    const l1 = layer('perlin', { noiseScale: 0.001, angleMultiplier: 1.0 });
    const l2 = layer('perlin', { noiseScale: 0.001, angleMultiplier: 4.0 });
    const a1 = sampleLayer(l1, 300, 400, CTX).angle;
    const a2 = sampleLayer(l2, 300, 400, CTX).angle;
    expect(a2).toBeCloseTo(a1 * 4, 4);
  });
});

// ─── curl ────────────────────────────────────────────────────────────────────

describe('evaluatePreparedLayer: curl', () => {
  it('with constant noise (zero gradient): returns angle 0', () => {
    // dPdy = (0.5 - 0.5) / ... = 0, dPdx = 0 → magnitude below threshold → 0
    const l = layer('curl', { noiseScale: 0.001 });
    expectAngle(sampleLayer(l, 300, 400, CTX), 0);
  });

  it('with spatially varying noise: returns finite angle', () => {
    const l = layer('curl', { noiseScale: 0.001 });
    const varyingCtx: FieldEvalContext = {
      ...CTX,
      scalar: scalarFieldFromSampler(
        (x, y = 0) => (Math.sin(x * 0.31) * Math.cos(y * 0.17) + 1) / 2,
        { kind: 'formula', rangeKind: 'unit', label: 'varying test scalar' },
      ),
    };
    const sample = sampleLayer(l, 300, 400, varyingCtx);
    expect(isFinite(sample.angle)).toBe(true);
    // Curl should be roughly perpendicular to the gradient — no specific value,
    // but it must be in [-PI, PI]
    expect(sample.angle).toBeGreaterThanOrEqual(-Math.PI);
    expect(sample.angle).toBeLessThanOrEqual(Math.PI);
  });
});

describe('prepared scalar sources', () => {
  it('resolves ref sources and evaluates through the prepared path', () => {
    const l = layer('perlin', {
      noiseScale: 0.001,
      angleMultiplier: 2,
      scalarSource: { type: 'ref', id: 'alt' },
    });
    const ctx: FieldEvalContext = {
      ...CTX,
      scalarFields: new Map([
        [
          'alt',
          scalarFieldFromSampler(
            () => 0.25,
            { kind: 'noise', rangeKind: 'unit', label: 'alternate scalar' },
          ),
        ],
      ]),
    };
    const prepared = prepareFieldLayers([l], ctx).layers[0];
    expect(prepared).toBeDefined();
    expect(evaluatePreparedLayer(prepared!, 300, 400, ctx).angle).toBeCloseTo(Math.PI / 2);
  });

  it('throws a clear error for missing scalar refs', () => {
    const l = layer('perlin', { scalarSource: { type: 'ref', id: 'missing' } });
    expect(() => prepareFieldLayers([l], CTX)).toThrow('missing');
  });

  it('compiles inline scalar configs once for buildLayeredFn', () => {
    const l = layer('perlin', {
      noiseScale: 1,
      angleMultiplier: 2,
      scalarSource: { type: 'inline', config: { type: 'constant', value: 0.25 } },
    });
    const fn = buildLayeredFn([l], CTX);
    expect(fn(0, 0).angle).toBeCloseTo(Math.PI / 2);
    expect(fn(100, 100).angle).toBeCloseTo(Math.PI / 2);
  });
});

// ─── domainWarp ──────────────────────────────────────────────────────────────

describe('evaluatePreparedLayer: domainWarp', () => {
  it('with constant noise=0.5 and angleMultiplier=2: angle = PI', () => {
    // wx = 0.5*200=100, wy=100; noise at warped point = 0.5
    // angle = 0.5 * PI * 2 = PI
    const l = layer('domainWarp', { noiseScale: 0.001, angleMultiplier: 2.0, warpAmount: 200 });
    expectAngle(sampleLayer(l, 300, 400, CTX), Math.PI);
  });
});

// ─── perlinVortex ────────────────────────────────────────────────────────────

describe('evaluatePreparedLayer: perlinVortex', () => {
  it('at the center: blend=0, pure vortex dominates → angle = PI/2', () => {
    // At center (750, 1000): dist=0, d=0, blend=0
    // vortexAngle = atan2(0,0)+PI/2 = PI/2
    // vx = cos(PI/2)*1 + cos(noiseAngle)*0 = 0
    // vy = sin(PI/2)*1 + sin(noiseAngle)*0 = 1
    // angle = atan2(1, 0) = PI/2
    const l = layer('perlinVortex', {
      centerX: 0.5,
      centerY: 0.5,
      noiseScale: 0.001,
      angleMultiplier: 2.0,
    });
    expectAngle(sampleLayer(l, 750, 1000, CTX), Math.PI / 2);
  });

  it('far from center: blend=1, pure noise dominates → angle = PI (noise=0.5, mult=2)', () => {
    // At (1500, 1000): dist=750, d=750/750=1.0, blend=1.0
    // noiseAngle = 0.5*PI*2 = PI
    // vx = cos(PI/2)*0 + cos(PI)*1 = -1
    // vy ≈ 0
    // angle = PI
    const l = layer('perlinVortex', {
      centerX: 0.5,
      centerY: 0.5,
      noiseScale: 0.001,
      angleMultiplier: 2.0,
    });
    expectAngle(sampleLayer(l, 1500, 1000, CTX), Math.PI);
  });
});

// ─── custom ──────────────────────────────────────────────────────────────────

describe('evaluatePreparedLayer: custom', () => {
  it('formula "1.5" returns 1.5 everywhere', () => {
    const l = layer('custom', { formula: '1.5' });
    expectAngle(sampleLayer(l, 0, 0, CTX), 1.5);
    expectAngle(sampleLayer(l, 750, 1000, CTX), 1.5);
  });

  it('formula "x * 0.001" at (500, 0) returns 0.5', () => {
    const l = layer('custom', { formula: 'x * 0.001' });
    expectAngle(sampleLayer(l, 500, 0, CTX), 0.5);
  });

  it('invalid formula returns 0', () => {
    const l = layer('custom', { formula: 'this is not valid JS!!!@#$' });
    expectAngle(sampleLayer(l, 0, 0, CTX), 0);
  });

  it('formula using sin/cos/atan2', () => {
    const l = layer('custom', { formula: 'atan2(sin(x * 0.01), cos(y * 0.01))' });
    const sample = sampleLayer(l, 300, 400, CTX);
    const expected = Math.atan2(Math.sin(3), Math.cos(4));
    expectAngle(sample, expected);
  });
});

// ─── buildLayeredFn ──────────────────────────────────────────────────────────

describe('buildLayeredFn', () => {
  it('empty layers returns angle 0', () => {
    const fn = buildLayeredFn([], CTX);
    const sample = fn(300, 400);
    expectSample(sample, 0);
  });

  it('single constant layer returns its angle', () => {
    const fn = buildLayeredFn([layer('constant', { angle: 1.2, weight: 1 })], CTX);
    expectAngle(fn(300, 400), 1.2);
  });

  it('two opposing constant layers (0 and PI, equal weight) → vectors cancel, vx≈0, result near ±PI/2 or 0', () => {
    // In exact math: vx=0, vy=0 → atan2(0,0)=0.
    // In floating point: sin(PI)≈1.2e-16, so vy≈ε, atan2(ε,0)=PI/2.
    // We only verify the result is finite — the cancellation is near-singular.
    const fn = buildLayeredFn([
      layer('constant', { angle: 0, weight: 1 }),
      layer('constant', { angle: Math.PI, weight: 1 }),
    ], CTX);
    expect(isFinite(fn(300, 400).angle)).toBe(true);
  });

  it('two perpendicular constant layers (0 and PI/2, equal weight) → PI/4', () => {
    const fn = buildLayeredFn([
      layer('constant', { angle: 0, weight: 1 }),
      layer('constant', { angle: Math.PI / 2, weight: 1 }),
    ], CTX);
    // vx = cos(0) + cos(PI/2) = 1 + 0 = 1
    // vy = sin(0) + sin(PI/2) = 0 + 1 = 1
    // atan2(1, 1) = PI/4
    expectAngle(fn(300, 400), Math.PI / 4);
  });

  it('weight=0 layer contributes nothing', () => {
    const fn = buildLayeredFn([
      layer('constant', { angle: 1.0, weight: 1 }),
      layer('constant', { angle: 2.0, weight: 0 }),
    ], CTX);
    expectAngle(fn(300, 400), 1.0);
  });

  it('layered fn speed is 1.0 in Phase 1', () => {
    const fn = buildLayeredFn([layer('constant', { angle: 1.0, weight: 1 })], CTX);
    expect(fn(300, 400).speed).toBeCloseTo(1.0, 4);
  });
});

// ─── buildField + sampleField ────────────────────────────────────────────────

describe('buildField + sampleField', () => {
  it('constant angle=1.0 field: all cells have angle≈1.0', () => {
    const fn = buildLayeredFn([layer('constant', { angle: 1.0, weight: 1 })], CTX);
    const field = buildField(fn, CW, CH, 10);

    expect(field.angleCols).toBeGreaterThan(0);
    expect(field.angleRows).toBeGreaterThan(0);
    expect(field.angles.length).toBe(field.angleCols * field.angleRows);
    expect(field.speeds.length).toBe(field.angleCols * field.angleRows);

    // All stored angles should be 1.0
    for (const a of field.angles) {
      expect(a).toBeCloseTo(1.0, 4);
    }
  });

  it('sampleField bilinear interpolation: constant field returns same angle anywhere', () => {
    const fn = buildLayeredFn([layer('constant', { angle: 0.7, weight: 1 })], CTX);
    const field = buildField(fn, CW, CH, 10);

    expect(sampleField(field, 0, 0).angle).toBeCloseTo(0.7, 4);
    expect(sampleField(field, 750, 1000).angle).toBeCloseTo(0.7, 4);
    expect(sampleField(field, 1499, 1999).angle).toBeCloseTo(0.7, 4);
  });

  it('sampleField clamps out-of-bounds coordinates', () => {
    const fn = buildLayeredFn([layer('constant', { angle: 1.0, weight: 1 })], CTX);
    const field = buildField(fn, CW, CH, 10);

    expect(sampleField(field, -100, -100).angle).toBeCloseTo(1.0, 4);
    expect(sampleField(field, CW + 100, CH + 100).angle).toBeCloseTo(1.0, 4);
  });

  it('sampleField interpolates angles correctly at a mid-grid point', () => {
    // Build a field where angle varies: we use vortex so different cells differ.
    const fn = buildLayeredFn([layer('vortex', { centerX: 0.5, centerY: 0.5 })], CTX);
    const field = buildField(fn, CW, CH, 10);

    // Sample at the exact center should match the evaluated angle at center
    const direct = sampleLayer(layer('vortex', { centerX: 0.5, centerY: 0.5 }), 750, 1000, CTX);
    const sampled = sampleField(field, 750, 1000);
    // Bilinear interpolation from the grid should be close (not exact — cell size = 10)
    expect(Math.abs(sampled.angle - direct.angle)).toBeLessThan(0.05);
  });
});

// ─── fieldDivergence ─────────────────────────────────────────────────────────

describe('fieldDivergence', () => {
  it('constant angle field has zero divergence everywhere', () => {
    const fn = buildLayeredFn([layer('constant', { angle: 1.0, weight: 1 })], CTX);
    const field = buildField(fn, CW, CH, 5);

    // At any interior point, all neighbours have the same angle → divergence = 0
    expect(fieldDivergence(field, 750, 1000, 20)).toBeCloseTo(0, 4);
    expect(fieldDivergence(field, 300, 400, 20)).toBeCloseTo(0, 4);
  });

  it('vortex field: divergence sign indicates convergence/divergence pattern', () => {
    const fn = buildLayeredFn([layer('vortex', { centerX: 0.5, centerY: 0.5 })], CTX);
    const field = buildField(fn, CW, CH, 5);

    // The divergence of a vortex field is well-defined (not necessarily 0)
    const div = fieldDivergence(field, 750, 1000, 30);
    expect(isFinite(div)).toBe(true);
  });
});
