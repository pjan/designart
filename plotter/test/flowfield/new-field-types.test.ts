/**
 * Phase 3: New field type tests
 * fbm, concentricRipples, julia, nFoldLattice, gravitationalLens,
 * harmonicSeries, phaseField, phasePortrait
 */
import { describe, expect, it } from 'vitest';
import {
  evaluatePreparedLayer,
  prepareFieldLayers,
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

// ─── fbm ─────────────────────────────────────────────────────────────────────

describe('evaluatePreparedLayer: fbm', () => {
  it('with 1 octave and constant noise=0.5: matches perlin output exactly', () => {
    const fbm1 = layer('fbm', { noiseScale: 0.001, angleMultiplier: 2.0, fbmOctaves: 1, fbmGain: 0.5 });
    const prl = layer('perlin', { noiseScale: 0.001, angleMultiplier: 2.0 });
    const a1 = sampleLayer(fbm1, 300, 400, CTX).angle;
    const a2 = sampleLayer(prl, 300, 400, CTX).angle;
    expect(a1).toBeCloseTo(a2, 5);
  });

  it('with 4 octaves: amplitude is blended across octaves (bounded output)', () => {
    const l = layer('fbm', { noiseScale: 0.001, angleMultiplier: 2.0, fbmOctaves: 4, fbmGain: 0.5 });
    const sample = sampleLayer(l, 300, 400, CTX);
    expect(isFinite(sample.angle)).toBe(true);
    // With noise=0.5, each octave contributes 0.5*PI*2*amp, total is weighted avg
    // angle = PI (same as perlin since noise is constant 0.5)
    expect(sample.angle).toBeCloseTo(Math.PI, 4);
  });

  it('more octaves with constant noise: same angle (constant noise distributes uniformly)', () => {
    const l1 = layer('fbm', { noiseScale: 0.001, angleMultiplier: 2.0, fbmOctaves: 1, fbmGain: 0.5 });
    const l4 = layer('fbm', { noiseScale: 0.001, angleMultiplier: 2.0, fbmOctaves: 4, fbmGain: 0.5 });
    // With constant noise=0.5, all octaves give the same fractional value
    // Result is the same regardless of octave count (weighted average of same value)
    expect(sampleLayer(l1, 300, 400, CTX).angle)
      .toBeCloseTo(sampleLayer(l4, 300, 400, CTX).angle, 4);
  });

  it('speed is 1.0', () => {
    const l = layer('fbm', { noiseScale: 0.001, angleMultiplier: 2.0, fbmOctaves: 4, fbmGain: 0.5 });
    expect(sampleLayer(l, 300, 400, CTX).speed).toBeCloseTo(1.0, 4);
  });

  it('with varying noise: different gains produce different outputs', () => {
    const varyCtx: FieldEvalContext = {
      ...CTX,
      scalar: scalarFieldFromSampler(
        (x, y = 0) => (Math.sin(x * 0.3 + y * 0.2) + 1) / 2,
        { kind: 'formula', rangeKind: 'unit', label: 'varying test scalar' },
      ),
    };
    const lSharp = layer('fbm', { noiseScale: 0.001, angleMultiplier: 2.0, fbmOctaves: 4, fbmGain: 1.0 });
    const lSmooth = layer('fbm', { noiseScale: 0.001, angleMultiplier: 2.0, fbmOctaves: 4, fbmGain: 0.3 });
    // Different gains must produce different angles with varying noise
    const a1 = sampleLayer(lSharp, 300, 400, varyCtx).angle;
    const a2 = sampleLayer(lSmooth, 300, 400, varyCtx).angle;
    expect(a1).not.toBeCloseTo(a2, 3);
  });
});

// ─── concentricRipples ───────────────────────────────────────────────────────

describe('evaluatePreparedLayer: concentricRipples', () => {
  const l = layer('concentricRipples', {
    centerX: 0.5,
    centerY: 0.5,
    frequency: 0.02,
    angleMultiplier: 1.0,
  });
  // cx=750, cy=1000

  it('at centre: dist=0, sin(0)=0, angle = 0', () => {
    // angle = sin(0 * 0.02) * PI * 1.0 = 0
    expect(sampleLayer(l, 750, 1000, CTX).angle).toBeCloseTo(0, 5);
  });

  it('angle = sin(dist * frequency) * PI * angleMultiplier', () => {
    // At (1500, 1000): dist = 750
    // sin(750 * 0.02) * PI = sin(15) * PI
    const expected = Math.sin(750 * 0.02) * Math.PI * 1.0;
    expect(sampleLayer(l, 1500, 1000, CTX).angle).toBeCloseTo(expected, 4);
  });

  it('repeats at wavelength 2π / frequency', () => {
    // wavelength = 2π / 0.02 ≈ 314.16 units
    // Two points at dist d and d + wavelength should give the same angle
    const wavelength = (2 * Math.PI) / 0.02;
    const d1 = 100;
    const d2 = d1 + wavelength;
    // Point at distance d1 to the right: (750 + d1, 1000)
    const a1 = sampleLayer(l, 750 + d1, 1000, CTX).angle;
    const a2 = sampleLayer(l, 750 + d2, 1000, CTX).angle;
    expect(a1).toBeCloseTo(a2, 3);
  });

  it('speed is 1.0', () => {
    expect(sampleLayer(l, 300, 400, CTX).speed).toBeCloseTo(1.0, 4);
  });
});

// ─── julia ───────────────────────────────────────────────────────────────────

describe('evaluatePreparedLayer: julia', () => {
  const l = layer('julia', {
    centerX: 0.5,
    centerY: 0.5,
    cReal: -0.7,
    cImag: 0.27,
    iterations: 4,
    variant: 'julia',
  });

  it('returns a finite angle at an arbitrary point', () => {
    const sample = sampleLayer(l, 300, 400, CTX);
    expect(isFinite(sample.angle)).toBe(true);
  });

  it('angle is in a reasonable range', () => {
    const a = sampleLayer(l, 750, 1000, CTX).angle;
    // atan2 output: can be any finite value, just check it's finite
    expect(isFinite(a)).toBe(true);
  });

  it('more iterations produces different output from fewer', () => {
    const l1 = layer('julia', { cReal: -0.7, cImag: 0.27, iterations: 1, variant: 'julia' });
    const l4 = layer('julia', { cReal: -0.7, cImag: 0.27, iterations: 4, variant: 'julia' });
    const a1 = sampleLayer(l1, 300, 400, CTX).angle;
    const a4 = sampleLayer(l4, 300, 400, CTX).angle;
    expect(a1).not.toBeCloseTo(a4, 3);
  });

  it('different c values produce different outputs', () => {
    const l1 = layer('julia', { cReal: -0.7, cImag: 0.27, iterations: 4, variant: 'julia' });
    const l2 = layer('julia', { cReal: 0.3, cImag: -0.5, iterations: 4, variant: 'julia' });
    const a1 = sampleLayer(l1, 300, 400, CTX).angle;
    const a2 = sampleLayer(l2, 300, 400, CTX).angle;
    expect(a1).not.toBeCloseTo(a2, 2);
  });

  it('speed is 1.0', () => {
    expect(sampleLayer(l, 300, 400, CTX).speed).toBeCloseTo(1.0, 4);
  });
});

// ─── nFoldLattice ────────────────────────────────────────────────────────────

describe('evaluatePreparedLayer: nFoldLattice', () => {
  it('folds=1 is trivially periodic', () => {
    const l = layer('nFoldLattice', { frequency: 0.005, folds: 1, phaseOffset: 0 });
    const sample = sampleLayer(l, 300, 400, CTX);
    expect(isFinite(sample.angle)).toBe(true);
  });

  it('folds=2 produces a woven pattern (atan2 of sin/cos)', () => {
    const l = layer('nFoldLattice', { frequency: 0.005, folds: 2, phaseOffset: 0 });
    const a = sampleLayer(l, 300, 400, CTX).angle;
    // f=0.005; k=0: theta=0, wave=300*0.005+0=1.5; k=1: theta=PI, wave=-300*0.005+0=-1.5
    // sumCos = cos(1.5)+cos(-1.5) = 2*cos(1.5); sumSin = sin(1.5)+sin(-1.5) = 0
    // angle = atan2(0, 2*cos(1.5)) = 0 (since cos(1.5)>0)
    expect(a).toBeCloseTo(0, 3);
  });

  it('folds=3 at origin (0,0): all waves have same phase → angle = 0', () => {
    // At (0,0): wave = (0*cos(θ) + 0*sin(θ)) * f + 0 = 0 for all k
    // → sumCos = 3, sumSin = 0 → angle = atan2(0, 3) = 0
    const l = layer('nFoldLattice', { frequency: 0.005, folds: 3, phaseOffset: 0 });
    expect(sampleLayer(l, 0, 0, CTX).angle).toBeCloseTo(0, 4);
  });

  it('folds=6 at origin: also gives angle = 0', () => {
    const l = layer('nFoldLattice', { frequency: 0.005, folds: 6, phaseOffset: 0 });
    expect(sampleLayer(l, 0, 0, CTX).angle).toBeCloseTo(0, 4);
  });

  it('speed is 1.0', () => {
    const l = layer('nFoldLattice', { frequency: 0.005, folds: 6, phaseOffset: 0 });
    expect(sampleLayer(l, 300, 400, CTX).speed).toBeCloseTo(1.0, 4);
  });
});

// ─── gravitationalLens ───────────────────────────────────────────────────────

describe('evaluatePreparedLayer: gravitationalLens', () => {
  const l = layer('gravitationalLens', {
    centerX: 0.5,
    centerY: 0.5,
    obstacleRadius: 0.1,
    angleMultiplier: 1.5,
  });
  // cx=750, cy=1000, r0=150

  it('very far away: angle approaches PI/2 (horizontal flow, vortex baseline)', () => {
    // Far to the right: atan2(0, 750) + PI/2 + small_warp ≈ PI/2
    const a = sampleLayer(l, 1500, 1000, CTX).angle;
    // atan2(1000-1000, 1500-750) + PI/2 = 0 + PI/2 = PI/2, plus small warp
    expect(a).toBeCloseTo(Math.PI / 2, 0); // rough agreement
  });

  it('closer to mass: stronger warp deflection', () => {
    const near = sampleLayer(l, 900, 1000, CTX).angle;   // dist=150 = r0
    const far = sampleLayer(l, 1500, 1000, CTX).angle;   // dist=750 = 5*r0
    // The warp term pow(r0/r, exp) is larger when r is smaller
    const nearWarp = Math.abs(near - Math.PI / 2);
    const farWarp = Math.abs(far - Math.PI / 2);
    expect(nearWarp).toBeGreaterThan(farWarp);
  });

  it('speed < 1.0 inside influence radius, = 1.0 far away', () => {
    // r0 = 0.1 * 1500 = 150. Point at (800, 1000): dist=50 < r0 → speed = 50/150 ≈ 0.33
    const insideRadius = sampleLayer(l, 800, 1000, CTX).speed;
    const far = sampleLayer(l, 1500, 1000, CTX).speed;  // dist=750 >> r0
    expect(insideRadius).toBeLessThan(1.0);
    expect(far).toBeCloseTo(1.0, 3);
  });
});

// ─── harmonicSeries ──────────────────────────────────────────────────────────

describe('evaluatePreparedLayer: harmonicSeries', () => {
  it('harmonics=1 matches a single sin*cos product', () => {
    const l = layer('harmonicSeries', { frequency: 0.004, harmonics: 1, angleMultiplier: 1.0 });
    const sample = sampleLayer(l, 300, 400, CTX);
    const f = 0.004;
    const expected = Math.sin(300 * f) * Math.cos(400 * f) * Math.PI;
    expect(sample.angle).toBeCloseTo(expected, 4);
  });

  it('output is bounded (finite)', () => {
    const l = layer('harmonicSeries', { frequency: 0.004, harmonics: 7, angleMultiplier: 1.0 });
    const a = sampleLayer(l, 300, 400, CTX).angle;
    expect(isFinite(a)).toBe(true);
  });

  it('more harmonics adds detail (different from 1 harmonic)', () => {
    const l1 = layer('harmonicSeries', { frequency: 0.004, harmonics: 1, angleMultiplier: 1.0 });
    const l7 = layer('harmonicSeries', { frequency: 0.004, harmonics: 7, angleMultiplier: 1.0 });
    const a1 = sampleLayer(l1, 300, 400, CTX).angle;
    const a7 = sampleLayer(l7, 300, 400, CTX).angle;
    expect(a1).not.toBeCloseTo(a7, 3);
  });

  it('speed is 1.0', () => {
    const l = layer('harmonicSeries', { frequency: 0.004, harmonics: 4, angleMultiplier: 1.0 });
    expect(sampleLayer(l, 300, 400, CTX).speed).toBeCloseTo(1.0, 4);
  });
});

// ─── phaseField ──────────────────────────────────────────────────────────────

describe('evaluatePreparedLayer: phaseField', () => {
  it('at (0, 0): atan2(cos(0), sin(0)) = atan2(1, 0) = PI/2', () => {
    const l = layer('phaseField', { frequency: 0.008, frequency2: 0.005 });
    // angle = atan2(cos(0*0.008 + 0*0.005), sin(0*0.008 - 0*0.005))
    //       = atan2(cos(0), sin(0)) = atan2(1, 0) = PI/2
    expect(sampleLayer(l, 0, 0, CTX).angle).toBeCloseTo(Math.PI / 2, 4);
  });

  it('output depends on both frequencies', () => {
    const l1 = layer('phaseField', { frequency: 0.008, frequency2: 0.005 });
    const l2 = layer('phaseField', { frequency: 0.008, frequency2: 0.010 });
    const a1 = sampleLayer(l1, 300, 400, CTX).angle;
    const a2 = sampleLayer(l2, 300, 400, CTX).angle;
    expect(a1).not.toBeCloseTo(a2, 3);
  });

  it('computed analytically', () => {
    const l = layer('phaseField', { frequency: 0.008, frequency2: 0.005 });
    const f1 = 0.008, f2 = 0.005;
    const expected = Math.atan2(Math.cos(300 * f1 + 400 * f2), Math.sin(300 * f1 - 400 * f2));
    expect(sampleLayer(l, 300, 400, CTX).angle).toBeCloseTo(expected, 4);
  });

  it('speed is 1.0', () => {
    const l = layer('phaseField', { frequency: 0.008, frequency2: 0.005 });
    expect(sampleLayer(l, 300, 400, CTX).speed).toBeCloseTo(1.0, 4);
  });
});

// ─── phasePortrait ───────────────────────────────────────────────────────────

describe('evaluatePreparedLayer: phasePortrait', () => {
  it('vanDerPol: returns finite angle at arbitrary points', () => {
    const l = layer('phasePortrait', { variant: 'vanDerPol', portraitA: 1.0, centerX: 0.5, centerY: 0.5 });
    expect(isFinite(sampleLayer(l, 300, 400, CTX).angle)).toBe(true);
    expect(isFinite(sampleLayer(l, 750, 1000, CTX).angle)).toBe(true);
  });

  it('lorenz2d: returns finite angle', () => {
    const l = layer('phasePortrait', {
      variant: 'lorenz2d',
      portraitA: 10,
      portraitB: 28,
      centerX: 0.5,
      centerY: 0.5,
    });
    expect(isFinite(sampleLayer(l, 300, 400, CTX).angle)).toBe(true);
  });

  it('lotkaVolterra: returns finite angle', () => {
    const l = layer('phasePortrait', {
      variant: 'lotkaVolterra',
      portraitA: 1.0,
      portraitB: 1.0,
      centerX: 0.5,
      centerY: 0.5,
    });
    expect(isFinite(sampleLayer(l, 300, 400, CTX).angle)).toBe(true);
  });

  it('different variants produce different output at the same point', () => {
    const lVdP = layer('phasePortrait', { variant: 'vanDerPol', portraitA: 1.0, centerX: 0.5, centerY: 0.5 });
    const lLrz = layer('phasePortrait', { variant: 'lorenz2d', portraitA: 10, portraitB: 28, centerX: 0.5, centerY: 0.5 });
    const a1 = sampleLayer(lVdP, 300, 400, CTX).angle;
    const a2 = sampleLayer(lLrz, 300, 400, CTX).angle;
    expect(a1).not.toBeCloseTo(a2, 2);
  });

  it('vanDerPol at exact centre (normalised 0,0): fixed point — vx=0, vy=0 → angle=0', () => {
    // At cx=750, cy=1000 (canvas centre): nx=0, ny=0
    // vx = ny = 0, vy = mu*(1-0)*0 - 0 = 0 → atan2(0,0) = 0
    const l = layer('phasePortrait', { variant: 'vanDerPol', portraitA: 1.0, centerX: 0.5, centerY: 0.5 });
    expect(sampleLayer(l, 750, 1000, CTX).angle).toBeCloseTo(0, 4);
  });

  it('speed is finite and positive', () => {
    const l = layer('phasePortrait', { variant: 'vanDerPol', portraitA: 1.0, centerX: 0.5, centerY: 0.5 });
    const s = sampleLayer(l, 300, 400, CTX).speed;
    expect(isFinite(s)).toBe(true);
    expect(s).toBeGreaterThanOrEqual(0);
  });
});
