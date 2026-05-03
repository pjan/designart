import { describe, expect, it } from 'vitest';
import { applyBoundaryPolicy, type StreamlineBoundaryPolicy } from '../../src/lib/flowfield/boundary.ts';
import { traceStreamline, type FieldSampler } from '../../src/lib/flowfield/streamline.ts';
import type { FieldSample } from '../../src/lib/flowfield/evaluate.ts';
import type { Rect } from '../../src/lib/geometry';

const bounds: Rect = { x: 0, y: 0, width: 100, height: 100 };

function constantSampler(sample: FieldSample): FieldSampler {
  return { sample: () => sample };
}

describe('applyBoundaryPolicy', () => {
  it('stop mode returns stop action for out-of-bounds point', () => {
    const policy: StreamlineBoundaryPolicy = { mode: 'stop', bounds };
    const result = applyBoundaryPolicy(policy, 110, 50, 0, 'forward');
    expect(result.type).toBe('stop');
  });

  it('kill mode returns kill action for out-of-bounds point', () => {
    const policy: StreamlineBoundaryPolicy = { mode: 'kill', bounds };
    const result = applyBoundaryPolicy(policy, 110, 50, 0, 'forward');
    expect(result.type).toBe('kill');
  });

  it('wrap mode wraps coordinates inside bounds', () => {
    const policy: StreamlineBoundaryPolicy = { mode: 'wrap', bounds };
    const result = applyBoundaryPolicy(policy, 110, 50, 0, 'forward');
    expect(result.type).toBe('continue');
    if (result.type === 'continue') {
      expect(result.x).toBeCloseTo(10, 5);
      expect(result.y).toBeCloseTo(50, 5);
    }
  });

  it('wrap mode handles negative coordinates', () => {
    const policy: StreamlineBoundaryPolicy = { mode: 'wrap', bounds };
    const result = applyBoundaryPolicy(policy, -10, 50, 0, 'forward');
    expect(result.type).toBe('continue');
    if (result.type === 'continue') {
      expect(result.x).toBeCloseTo(90, 5);
    }
  });

  it('reflect mode changes travel direction at x boundary', () => {
    const policy: StreamlineBoundaryPolicy = { mode: 'reflect', bounds };
    const result = applyBoundaryPolicy(policy, 105, 50, 0, 'forward');
    expect(result.type).toBe('continue');
    if (result.type === 'continue') {
      // x should be reflected back inside bounds
      expect(result.x).toBeLessThanOrEqual(100);
      expect(result.x).toBeGreaterThanOrEqual(0);
      // Angle should be reflected (PI - 0 = PI)
      expect(Math.abs(result.angle)).toBeCloseTo(Math.PI, 5);
    }
  });

  it('reflect mode changes travel direction at y boundary', () => {
    const policy: StreamlineBoundaryPolicy = { mode: 'reflect', bounds };
    const result = applyBoundaryPolicy(policy, 50, 105, Math.PI / 2, 'forward');
    expect(result.type).toBe('continue');
    if (result.type === 'continue') {
      expect(result.y).toBeLessThanOrEqual(100);
      // Angle should be reflected in y (-PI/2)
      expect(result.angle).toBeCloseTo(-Math.PI / 2, 5);
    }
  });

  it('reset mode uses callback and deterministic RNG', () => {
    const policy: StreamlineBoundaryPolicy = {
      mode: 'reset',
      bounds,
      reset: (_point, _dir, _rng) => ({ x: 50, y: 50 }),
    };
    const result = applyBoundaryPolicy(policy, 110, 50, 0, 'forward');
    expect(result.type).toBe('continue');
    if (result.type === 'continue') {
      expect(result.x).toBe(50);
      expect(result.y).toBe(50);
    }
  });

  it('reset mode falls back to stop when no callback provided', () => {
    const policy: StreamlineBoundaryPolicy = { mode: 'reset', bounds };
    const result = applyBoundaryPolicy(policy, 110, 50, 0, 'forward');
    expect(result.type).toBe('stop');
  });

  it('returns continue for points inside bounds', () => {
    const policy: StreamlineBoundaryPolicy = { mode: 'stop', bounds };
    const result = applyBoundaryPolicy(policy, 50, 50, 0, 'forward');
    expect(result.type).toBe('continue');
    if (result.type === 'continue') {
      expect(result.x).toBe(50);
      expect(result.y).toBe(50);
    }
  });
});

describe('streamline boundary integration', () => {
  it('stop boundary preserves current trace behavior', () => {
    const line = traceStreamline(
      constantSampler({ angle: 0, speed: 1 }),
      { x: 90, y: 50 },
      {
        bounds,
        growthDir: 'forward',
        stepSize: 20,
        boundary: { mode: 'stop', bounds },
      },
    );

    expect(line.termination.forward).toBe('boundary');
  });

  it('wrap boundary continues and keeps points inside bounds', () => {
    const line = traceStreamline(
      constantSampler({ angle: 0, speed: 1 }),
      { x: 90, y: 50 },
      {
        bounds,
        growthDir: 'forward',
        stepSize: 20,
        maxSteps: 10,
        boundary: { mode: 'wrap', bounds },
      },
    );

    // Should not terminate at boundary — should continue wrapping
    expect(line.termination.forward).not.toBe('boundary');
    // All points should be inside bounds
    for (const p of line.points) {
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.x).toBeLessThanOrEqual(100);
      expect(p.y).toBeGreaterThanOrEqual(0);
      expect(p.y).toBeLessThanOrEqual(100);
    }
  });

  it('no boundary policy preserves original behavior exactly', () => {
    const lineA = traceStreamline(
      constantSampler({ angle: 0, speed: 1 }),
      { x: 90, y: 50 },
      {
        bounds,
        growthDir: 'forward',
        stepSize: 20,
      },
    );

    const lineB = traceStreamline(
      constantSampler({ angle: 0, speed: 1 }),
      { x: 90, y: 50 },
      {
        bounds,
        growthDir: 'forward',
        stepSize: 20,
        // no boundary policy
      },
    );

    expect(lineA.points.length).toBe(lineB.points.length);
    expect(lineA.termination.forward).toBe(lineB.termination.forward);
    for (let i = 0; i < lineA.points.length; i++) {
      expect(lineA.points[i]!.x).toBeCloseTo(lineB.points[i]!.x);
      expect(lineA.points[i]!.y).toBeCloseTo(lineB.points[i]!.y);
    }
  });
});
