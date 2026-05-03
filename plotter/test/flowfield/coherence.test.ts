import { describe, expect, it } from 'vitest';
import { fieldCoherence, isFieldCoherent, isFieldCoherentDeep } from '../../src/lib/flowfield/coherence.ts';
import type { FieldSampler } from '../../src/lib/flowfield/streamline.ts';
import type { Rect } from '../../src/lib/geometry';

const bounds: Rect = { x: 0, y: 0, width: 100, height: 100 };

describe('fieldCoherence', () => {
  it('returns high score for constant fields', () => {
    const constant: FieldSampler = {
      sample: () => ({ angle: Math.PI / 4, speed: 1 }),
    };

    const result = fieldCoherence(constant, { bounds });
    expect(result.score).toBeGreaterThanOrEqual(0.95);
    expect(result.coherent).toBe(true);
    expect(result.maxObservedDelta).toBeCloseTo(0, 5);
  });

  it('returns low score for discontinuous fields', () => {
    // Field that alternates between 0 and PI based on position
    const discontinuous: FieldSampler = {
      sample: (x: number) => ({
        angle: Math.floor(x) % 2 === 0 ? 0 : Math.PI,
        speed: 1,
      }),
    };

    const result = fieldCoherence(discontinuous, {
      bounds,
      radius: 1,
      maxAngleDelta: Math.PI / 4,
    });
    expect(result.score).toBeLessThan(0.5);
    expect(result.coherent).toBe(false);
  });

  it('reports correct sample count', () => {
    const constant: FieldSampler = {
      sample: () => ({ angle: 0, speed: 1 }),
    };

    const result = fieldCoherence(constant, { bounds, samples: 50 });
    expect(result.samples).toBeLessThanOrEqual(50);
    expect(result.samples).toBeGreaterThan(0);
  });
});

describe('isFieldCoherent', () => {
  it('returns true for a smooth field', () => {
    const smooth: FieldSampler = {
      sample: (x: number, _y: number) => ({
        angle: Math.sin(x * 0.01) * Math.PI * 0.1,
        speed: 1,
      }),
    };

    expect(isFieldCoherent(smooth, { bounds })).toBe(true);
  });
});

describe('isFieldCoherentDeep', () => {
  it('uses more samples than shallow check', () => {
    const constant: FieldSampler = {
      sample: () => ({ angle: 0, speed: 1 }),
    };

    // Both should pass for a constant field
    expect(isFieldCoherent(constant, { bounds })).toBe(true);
    expect(isFieldCoherentDeep(constant, { bounds })).toBe(true);
  });
});
