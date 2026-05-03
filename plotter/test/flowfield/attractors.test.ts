import { describe, expect, it } from 'vitest';
import {
  pointAttractorField,
  cliffordAttractorField,
  deJongAttractorField,
} from '../../src/lib/flowfield/attractors.ts';

describe('pointAttractorField', () => {
  it('points toward a single attractor with positive strength', () => {
    const field = pointAttractorField({
      attractors: [{ position: { x: 100, y: 50 }, strength: 1 }],
    });

    // Point to the left of the attractor: should point rightward (angle ~ 0)
    const sample = field.sample(50, 50);
    expect(sample.angle).toBeCloseTo(0, 1);
    expect(sample.speed).toBeGreaterThan(0);
  });

  it('points away from a single attractor with negative strength', () => {
    const field = pointAttractorField({
      attractors: [{ position: { x: 100, y: 50 }, strength: -1 }],
    });

    // Point to the left of the attractor: negative strength should repel (angle ~ PI)
    const sample = field.sample(50, 50);
    expect(Math.abs(sample.angle)).toBeCloseTo(Math.PI, 1);
    expect(sample.speed).toBeGreaterThan(0);
  });

  it('combines multiple attractors by weighted vector sum', () => {
    const field = pointAttractorField({
      attractors: [
        { position: { x: 100, y: 0 }, strength: 1 },
        { position: { x: 0, y: 100 }, strength: 1 },
      ],
      falloff: 'none',
    });

    // From origin, equal-strength attractors at (100,0) and (0,100) should
    // produce a direction roughly at 45 degrees (PI/4)
    const sample = field.sample(0, 0);
    expect(sample.angle).toBeCloseTo(Math.PI / 4, 0.5);
  });

  it('returns zero speed at attractor position with softening', () => {
    const field = pointAttractorField({
      attractors: [{ position: { x: 50, y: 50 }, strength: 1 }],
      softening: 1,
    });

    // Very close to attractor, speed should be very small
    const sample = field.sample(50, 50);
    expect(sample.speed).toBeCloseTo(0, 1);
  });

  it('supports gaussian falloff', () => {
    const field = pointAttractorField({
      attractors: [{ position: { x: 50, y: 50 }, strength: 1, radius: 10 }],
      falloff: 'gaussian',
    });

    const close = field.sample(55, 50);
    const far = field.sample(200, 50);
    // Closer should have more influence
    expect(close.speed).toBeGreaterThan(far.speed);
  });

  it('supports smoothstep falloff with zero beyond radius', () => {
    const field = pointAttractorField({
      attractors: [{ position: { x: 50, y: 50 }, strength: 1, radius: 20 }],
      falloff: 'smoothstep',
    });

    const inside = field.sample(60, 50);
    const outside = field.sample(200, 50);
    expect(inside.speed).toBeGreaterThan(0);
    expect(outside.speed).toBe(0);
  });
});

describe('cliffordAttractorField', () => {
  it('matches the published Clifford formula', () => {
    const a = -1.4;
    const b = 1.6;
    const c = 1.0;
    const d = 0.7;
    const field = cliffordAttractorField({ a, b, c, d, scale: 1, center: { x: 0, y: 0 } });

    // For point (1, 1), the formula gives:
    // vx = sin(a*y) + c*cos(a*x) = sin(-1.4) + 1.0*cos(-1.4)
    // vy = sin(b*x) + d*cos(b*y) = sin(1.6) + 0.7*cos(1.6)
    const expectedVx = Math.sin(a * 1) + c * Math.cos(a * 1);
    const expectedVy = Math.sin(b * 1) + d * Math.cos(b * 1);
    const expectedAngle = Math.atan2(expectedVy, expectedVx);

    const sample = field.sample(1, 1);
    expect(sample.angle).toBeCloseTo(expectedAngle, 10);
  });

  it('returns finite angle and speed for normal domain samples', () => {
    const field = cliffordAttractorField({ a: -1.4, b: 1.6, c: 1.0, d: 0.7 });

    for (const x of [0, 50, 100, 200]) {
      for (const y of [0, 50, 100, 200]) {
        const sample = field.sample(x, y);
        expect(Number.isFinite(sample.angle)).toBe(true);
        expect(Number.isFinite(sample.speed)).toBe(true);
      }
    }
  });
});

describe('deJongAttractorField', () => {
  it('matches the published De Jong formula', () => {
    const a = -2.0;
    const b = -2.0;
    const c = -1.2;
    const d = 2.0;
    const field = deJongAttractorField({ a, b, c, d, scale: 1, center: { x: 0, y: 0 } });

    // For point (1, 1):
    // dx = sin(a*y) - cos(b*x)
    // dy = sin(c*x) - cos(d*y)
    const expectedDx = Math.sin(a * 1) - Math.cos(b * 1);
    const expectedDy = Math.sin(c * 1) - Math.cos(d * 1);
    const expectedAngle = Math.atan2(expectedDy, expectedDx);

    const sample = field.sample(1, 1);
    expect(sample.angle).toBeCloseTo(expectedAngle, 10);
  });

  it('returns finite angle and speed for normal domain samples', () => {
    const field = deJongAttractorField({ a: -2.0, b: -2.0, c: -1.2, d: 2.0 });

    for (const x of [0, 50, 100, 200]) {
      for (const y of [0, 50, 100, 200]) {
        const sample = field.sample(x, y);
        expect(Number.isFinite(sample.angle)).toBe(true);
        expect(Number.isFinite(sample.speed)).toBe(true);
      }
    }
  });
});
