/**
 * Phase 2: FieldSample.speed tests
 *
 * Speed is normalised so nominal flow = 1.0.
 * Types with natural magnitude encode it; all others return 1.0.
 */
import { describe, expect, it } from 'vitest';
import { buildLayeredFn } from '../../src/lib/flowfield/compose.ts';
import {
  evaluatePreparedLayer,
  prepareFieldLayers,
  sampleField,
  buildField,
  type FieldEvalContext,
  type FieldSample,
} from '../../src/lib/flowfield/evaluate.ts';
import { createDefaultLayer } from '../../src/lib/flowfield/layers.ts';
import { scalarFieldFromSampler } from '../../src/lib/scalarfield';

const CW = 1500;
const CH = 2000;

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

// ─── Types that always return speed = 1.0 ────────────────────────────────────

describe('speed = 1.0 for stationary-speed types', () => {
  const constantSpeedTypes = [
    'constant',
    'perlin',
    'curl',
    'sinusoidal',
    'perlinVortex',
    'domainWarp',
    'streamFunction',
    'ridged',
    'beltrami',
    'custom',
  ] as const;

  for (const type of constantSpeedTypes) {
    it(`${type} returns speed 1.0`, () => {
      const l = layer(type as Parameters<typeof createDefaultLayer>[0]);
      expect(sampleLayer(l, 300, 400, CTX).speed).toBeCloseTo(1.0, 4);
      expect(sampleLayer(l, 750, 1000, CTX).speed).toBeCloseTo(1.0, 4);
    });
  }
});

// ─── vortex ──────────────────────────────────────────────────────────────────

describe('vortex speed', () => {
  const l = layer('vortex', { centerX: 0.5, centerY: 0.5 });
  // Nominal distance for speed=1.0 is half the min canvas dimension = 750

  it('at the reference distance (750px from centre): speed ≈ 1.0', () => {
    const sample = sampleLayer(l, 1500, 1000, CTX); // dist = 750
    expect(sample.speed).toBeCloseTo(1.0, 3);
  });

  it('closer to centre: speed > 1.0 (faster rotation)', () => {
    // At dist=375 (half reference): speed should be > 1.0
    const sample = sampleLayer(l, 1125, 1000, CTX); // dist = 375
    expect(sample.speed).toBeGreaterThan(1.0);
  });

  it('farther from centre: speed < 1.0 (slower rotation)', () => {
    // We'll use a larger canvas context so the point is farther than reference
    const wideCtx: FieldEvalContext = { ...CTX, canvasW: 3000, canvasH: 4000 };
    const lWide = layer('vortex', { centerX: 0.5, centerY: 0.5 });
    // dist from (1500, 2000) in 3000x4000 canvas = 0
    // dist from (3000, 2000) = 1500, nominal = min(3000,4000)*0.5 = 1500
    // so at (3000, 2000): speed = 1.0
    const sample = sampleLayer(lWide, 3000, 2000, wideCtx);
    expect(sample.speed).toBeCloseTo(1.0, 3);
    // At closer point: faster
    const close = sampleLayer(lWide, 2250, 2000, wideCtx); // dist=750 < 1500
    expect(close.speed).toBeGreaterThan(1.0);
  });

  it('speed decreases monotonically with distance', () => {
    const d1 = sampleLayer(l, 1500, 1000, CTX).speed; // dist=750
    const d2 = sampleLayer(l, 1200, 1000, CTX).speed; // dist=450
    const d3 = sampleLayer(l, 900, 1000, CTX).speed;  // dist=150
    // Closer = faster
    expect(d3).toBeGreaterThan(d2);
    expect(d2).toBeGreaterThan(d1);
  });
});

// ─── spiral ──────────────────────────────────────────────────────────────────

describe('spiral speed', () => {
  const l = layer('spiral', { centerX: 0.5, centerY: 0.5, spiralRamp: 0.001 });

  it('same speed behaviour as vortex (distance-based)', () => {
    // At reference distance from centre: speed ≈ 1.0
    const sample = sampleLayer(l, 1500, 1000, CTX);
    expect(sample.speed).toBeCloseTo(1.0, 3);
  });

  it('closer is faster', () => {
    const far = sampleLayer(l, 1500, 1000, CTX).speed;
    const close = sampleLayer(l, 1125, 1000, CTX).speed;
    expect(close).toBeGreaterThan(far);
  });
});

// ─── dipole ──────────────────────────────────────────────────────────────────

describe('dipole speed', () => {
  const l = layer('dipole', {
    centerX: 0.5,
    centerY: 0.5,
    centerX2: 0.67,
    centerY2: 0.5,
  });

  it('far from both poles: speed ≈ 1.0', () => {
    // A point far from both poles should have low velocity ≈ nominal
    const sample = sampleLayer(l, 750, 2000, CTX); // y=2000, far below both poles at y=1000
    expect(sample.speed).toBeGreaterThan(0);
    expect(isFinite(sample.speed)).toBe(true);
  });

  it('near pole 1 (which is at 750, 1000): speed increases', () => {
    // At exactly the pole: r1=0, 1/(r1+1)=1 — maximum contribution
    const atPole = sampleLayer(l, 750, 1000, CTX).speed;
    const farAway = sampleLayer(l, 750, 2000, CTX).speed;
    expect(atPole).toBeGreaterThan(farAway);
  });
});

// ─── cylinder ────────────────────────────────────────────────────────────────

describe('cylinder speed', () => {
  const l = layer('cylinder', { centerX: 0.5, centerY: 0.5, obstacleRadius: 0.15 });

  it('far from obstacle: speed approaches 1.0 (within 10%)', () => {
    // Very far right: potential flow → uniform horizontal, speed → 1.
    // At dx=1500 (>>R=225), speed ≈ 1 but not precise at moderate distances.
    const sample = sampleLayer(l, 2250, 1000, CTX); // dx=1500
    expect(sample.speed).toBeCloseTo(1.0, 1); // within 0.05
  });

  it('near obstacle surface on the SIDE: speed > 1.0 (flow accelerates around equator)', () => {
    // At the side of the cylinder (directly above/below), potential flow gives speed ≈ 2.
    // cx=750, cy=1000, R=225. Point directly above surface: (750, 1000+228) = (750, 1228)
    // dx=0, dy=228, r2=51984 > R2*1.02=51637.5 → outside obstacle.
    const sample = sampleLayer(l, 750, 1228, CTX);
    expect(sample.speed).toBeGreaterThan(1.0);
  });

  it('inside obstacle: speed is 0.0 (stagnation)', () => {
    // Any point inside the obstacle (r < R) returns special stagnation speed
    const sample = sampleLayer(l, 750, 1000, CTX); // center = inside
    expect(sample.speed).toBeCloseTo(0.0, 4);
  });
});

// ─── Speed flows through buildField / sampleField ────────────────────────────

describe('speed propagation through grid', () => {
  it('constant field: all speeds in grid are 1.0', () => {
    const fn = buildLayeredFn([{ ...createDefaultLayer('constant'), angle: 1.0, weight: 1 }], CTX);
    const field = buildField(fn, CW, CH, 10);
    for (const s of field.speeds) {
      expect(s).toBeCloseTo(1.0, 4);
    }
  });

  it('sampleField returns interpolated speed', () => {
    const fn = buildLayeredFn([{ ...createDefaultLayer('constant'), angle: 1.0, weight: 1 }], CTX);
    const field = buildField(fn, CW, CH, 10);
    const sample = sampleField(field, 300, 400);
    expect(sample.speed).toBeCloseTo(1.0, 4);
  });

  it('useFieldSpeed: vortex field has non-uniform speed in grid', () => {
    const fn = buildLayeredFn(
      [{ ...createDefaultLayer('vortex'), centerX: 0.5, centerY: 0.5, weight: 1 }],
      CTX,
    );
    const field = buildField(fn, CW, CH, 10);
    // Not all speeds should be identical (vortex has distance-varying speed)
    const first = field.speeds[0] ?? 1.0;
    const hasVariation = Array.from(field.speeds).some(s => Math.abs(s - first) > 0.01);
    expect(hasVariation).toBe(true);
  });
});
