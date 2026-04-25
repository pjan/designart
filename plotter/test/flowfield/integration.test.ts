/**
 * Phase 4: IntegrationModifiers tests
 */
import { describe, expect, it } from 'vitest';
import {
  applyIntegrationModifiers,
  defaultIntegrationModifiers,
  type IntegrationModifiers,
} from '../../src/lib/flowfield/integration.ts';

// ─── defaultIntegrationModifiers ─────────────────────────────────────────────

describe('defaultIntegrationModifiers', () => {
  it('returns correct defaults', () => {
    const m = defaultIntegrationModifiers();
    expect(m.gravityDrift).toBe(0);
    expect(m.quantizeSteps).toBe(0);
    expect(m.adaptiveStep).toBe(false);
    expect(m.stepMultiplier).toBe(1.0);
    expect(m.useFieldSpeed).toBe(false);
  });
});

// ─── applyIntegrationModifiers — gravityDrift ─────────────────────────────────

describe('applyIntegrationModifiers: gravityDrift', () => {
  it('no drift: output angle = sampled angle', () => {
    const m: IntegrationModifiers = { ...defaultIntegrationModifiers(), gravityDrift: 0 };
    const result = applyIntegrationModifiers(1.0, 1.0, 10, m, 0);
    expect(result.angle).toBeCloseTo(1.0, 5);
    expect(result.cumulativeDrift).toBeCloseTo(0, 5);
  });

  it('drift accumulates: output angle = sampledAngle + cumulativeDrift + drift', () => {
    const m: IntegrationModifiers = { ...defaultIntegrationModifiers(), gravityDrift: 0.01 };
    // Step 1: cumulativeDrift=0 → new drift = 0.01, angle = 1.0 + 0.01
    const r1 = applyIntegrationModifiers(1.0, 1.0, 10, m, 0);
    expect(r1.angle).toBeCloseTo(1.01, 5);
    expect(r1.cumulativeDrift).toBeCloseTo(0.01, 5);
    // Step 2: cumulativeDrift=0.01 → new drift = 0.02, angle = 1.0 + 0.02
    const r2 = applyIntegrationModifiers(1.0, 1.0, 10, m, r1.cumulativeDrift);
    expect(r2.angle).toBeCloseTo(1.02, 5);
    expect(r2.cumulativeDrift).toBeCloseTo(0.02, 5);
  });

  it('negative drift: decreases angle', () => {
    const m: IntegrationModifiers = { ...defaultIntegrationModifiers(), gravityDrift: -0.01 };
    const result = applyIntegrationModifiers(1.0, 1.0, 10, m, 0);
    expect(result.angle).toBeCloseTo(0.99, 5);
    expect(result.cumulativeDrift).toBeCloseTo(-0.01, 5);
  });

  it('cumulativeDrift is additive across steps', () => {
    const m: IntegrationModifiers = { ...defaultIntegrationModifiers(), gravityDrift: 0.05 };
    let drift = 0;
    for (let i = 0; i < 10; i++) {
      const r = applyIntegrationModifiers(0, 1.0, 10, m, drift);
      drift = r.cumulativeDrift;
    }
    expect(drift).toBeCloseTo(0.5, 4);
  });
});

// ─── applyIntegrationModifiers — quantizeSteps ───────────────────────────────

describe('applyIntegrationModifiers: quantizeSteps', () => {
  it('quantizeSteps=0: angle unchanged', () => {
    const m: IntegrationModifiers = { ...defaultIntegrationModifiers(), quantizeSteps: 0 };
    const result = applyIntegrationModifiers(1.234, 1.0, 10, m, 0);
    expect(result.angle).toBeCloseTo(1.234, 5);
  });

  it('quantizeSteps=4: snaps to multiples of PI/4', () => {
    const m: IntegrationModifiers = { ...defaultIntegrationModifiers(), quantizeSteps: 4 };
    // quantum = PI/4 ≈ 0.7854
    // 1.0 / 0.7854 ≈ 1.27 → rounds to 1 → 1 * PI/4 ≈ 0.7854
    const result = applyIntegrationModifiers(1.0, 1.0, 10, m, 0);
    expect(result.angle % (Math.PI / 4)).toBeCloseTo(0, 5);
  });

  it('quantizeSteps=2: snaps to multiples of PI/2', () => {
    const m: IntegrationModifiers = { ...defaultIntegrationModifiers(), quantizeSteps: 2 };
    // 0.9 → round(0.9 / (PI/2)) * (PI/2) = round(0.573) * (PI/2) = 1 * PI/2
    const result = applyIntegrationModifiers(0.9, 1.0, 10, m, 0);
    expect(result.angle).toBeCloseTo(Math.PI / 2, 4);
  });

  it('quantizeSteps applied after gravityDrift', () => {
    // With drift=0.5 and sampledAngle=0.3, effective angle before quant = 0.8
    // quantizeSteps=4: quantum=PI/4≈0.785, 0.8/0.785≈1.02→round to 1→PI/4
    const m: IntegrationModifiers = {
      ...defaultIntegrationModifiers(),
      gravityDrift: 0.5,
      quantizeSteps: 4,
    };
    const result = applyIntegrationModifiers(0.3, 1.0, 10, m, 0);
    const quantum = Math.PI / 4;
    expect(result.angle % quantum).toBeCloseTo(0, 4);
  });
});

// ─── applyIntegrationModifiers — stepSize ────────────────────────────────────

describe('applyIntegrationModifiers: stepSize', () => {
  it('defaults: stepSize = baseStep * stepMultiplier = baseStep', () => {
    const m = defaultIntegrationModifiers();
    const result = applyIntegrationModifiers(1.0, 1.0, 10, m, 0);
    expect(result.stepSize).toBeCloseTo(10, 5);
  });

  it('stepMultiplier=2: doubles step size', () => {
    const m: IntegrationModifiers = { ...defaultIntegrationModifiers(), stepMultiplier: 2.0 };
    const result = applyIntegrationModifiers(1.0, 1.0, 10, m, 0);
    expect(result.stepSize).toBeCloseTo(20, 5);
  });

  it('useFieldSpeed=false: speed ignored', () => {
    const m: IntegrationModifiers = { ...defaultIntegrationModifiers(), useFieldSpeed: false };
    const slow = applyIntegrationModifiers(1.0, 0.1, 10, m, 0);
    const fast = applyIntegrationModifiers(1.0, 5.0, 10, m, 0);
    expect(slow.stepSize).toBeCloseTo(fast.stepSize, 4);
  });

  it('useFieldSpeed=true: step scales with field speed', () => {
    const m: IntegrationModifiers = { ...defaultIntegrationModifiers(), useFieldSpeed: true };
    const slow = applyIntegrationModifiers(1.0, 0.5, 10, m, 0);
    const fast = applyIntegrationModifiers(1.0, 2.0, 10, m, 0);
    expect(fast.stepSize).toBeCloseTo(20, 4);  // 10 * 2.0
    expect(slow.stepSize).toBeCloseTo(5, 4);   // 10 * 0.5
  });

  it('useFieldSpeed=true + stepMultiplier: both applied', () => {
    const m: IntegrationModifiers = {
      ...defaultIntegrationModifiers(),
      useFieldSpeed: true,
      stepMultiplier: 0.5,
    };
    const result = applyIntegrationModifiers(1.0, 2.0, 10, m, 0);
    // 10 * 0.5 * 2.0 = 10
    expect(result.stepSize).toBeCloseTo(10, 4);
  });

  it('adaptiveStep=false: no curvature-based reduction', () => {
    const m: IntegrationModifiers = { ...defaultIntegrationModifiers(), adaptiveStep: false };
    // Even with very high curvature (previous angle was 0, current is PI), step unchanged
    const result = applyIntegrationModifiers(Math.PI, 1.0, 10, m, 0, 0);
    expect(result.stepSize).toBeCloseTo(10, 5);
  });

  it('adaptiveStep=true with high curvature: step is reduced', () => {
    const m: IntegrationModifiers = { ...defaultIntegrationModifiers(), adaptiveStep: true };
    // previousAngle = 0, currentAngle = PI/2: curvature = PI/2, > PI/8 threshold
    const result = applyIntegrationModifiers(Math.PI / 2, 1.0, 10, m, 0, 0);
    expect(result.stepSize).toBeLessThan(10);
  });

  it('adaptiveStep=true with low curvature: step is unchanged', () => {
    const m: IntegrationModifiers = { ...defaultIntegrationModifiers(), adaptiveStep: true };
    // previousAngle = 0, currentAngle = 0.01: tiny curvature
    const result = applyIntegrationModifiers(0.01, 1.0, 10, m, 0, 0);
    expect(result.stepSize).toBeCloseTo(10, 3);
  });
});
