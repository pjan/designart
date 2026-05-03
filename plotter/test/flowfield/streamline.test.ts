import { describe, expect, it } from 'vitest';
import { buildField, type FieldSample } from '../../src/lib/flowfield/evaluate.ts';
import type { Rect } from '../../src/lib/geometry';
import { defaultIntegrationModifiers } from '../../src/lib/flowfield/integration.ts';
import { PointProximityHash } from '../../src/lib/sampling';
import {
  samplerFromComputedField,
  traceStreamline,
  type FieldSampler,
  type TraceCallbacks,
} from '../../src/lib/flowfield/streamline.ts';

const bounds: Rect = { x: 0, y: 0, width: 100, height: 100 };

function sampler(sample: FieldSample): FieldSampler {
  return { sample: () => sample };
}

describe('traceStreamline', () => {
  it('traces forward through a constant field', () => {
    const line = traceStreamline(sampler({ angle: 0, speed: 1 }), { x: 10, y: 50 }, {
      bounds,
      growthDir: 'forward',
      stepSize: 10,
      maxLength: 30,
    });

    expect(line.seedIndex).toBe(0);
    expect(line.points.map((p) => p.x)).toEqual([10, 20, 30, 40]);
    expect(line.length).toBeCloseTo(30);
    expect(line.termination.forward).toBe('maxLength');
    expect(line.termination.backward).toBeUndefined();
  });

  it('traces in both directions and keeps seed in the middle', () => {
    const line = traceStreamline(sampler({ angle: 0, speed: 1 }), { x: 50, y: 50 }, {
      bounds,
      growthDir: 'both',
      stepSize: 10,
      maxLength: 20,
    });

    expect(line.seedIndex).toBe(2);
    expect(line.points[line.seedIndex]?.distance).toBe(0);
    expect(line.points.map((p) => p.x)).toEqual([30, 40, 50, 60, 70]);
    expect(line.length).toBeCloseTo(40);
  });

  it('terminates at boundaries and maxSteps', () => {
    const boundaryLine = traceStreamline(sampler({ angle: 0, speed: 1 }), { x: 90, y: 50 }, {
      bounds,
      growthDir: 'forward',
      stepSize: 10,
      maxSteps: 10,
    });
    expect(boundaryLine.termination.forward).toBe('boundary');

    const maxStepsLine = traceStreamline(sampler({ angle: 0, speed: 1 }), { x: 10, y: 50 }, {
      bounds,
      growthDir: 'forward',
      stepSize: 1,
      maxSteps: 2,
    });
    expect(maxStepsLine.termination.forward).toBe('maxSteps');
  });

  it('distinguishes invalid samples, singularities, obstacles, and stagnation', () => {
    const throwing: FieldSampler = { sample: () => { throw new Error('bad sample'); } };
    expect(traceStreamline(throwing, { x: 10, y: 10 }, { bounds }).termination.forward).toBe(
      'invalidSample',
    );
    expect(
      traceStreamline(sampler({ angle: Number.NaN, speed: 1 }), { x: 10, y: 10 }, { bounds })
        .termination.forward,
    ).toBe('singularity');
    expect(
      traceStreamline(sampler({ angle: 0, speed: 0 }), { x: 10, y: 10 }, { bounds }).termination
        .forward,
    ).toBe('insideObstacle');
    expect(
      traceStreamline(sampler({ angle: 0, speed: 0.001 }), { x: 10, y: 10 }, { bounds })
        .termination.forward,
    ).toBe('stagnation');
  });

  it('supports proximity and callback termination', () => {
    const proximity = new PointProximityHash(10, 100, 100);
    proximity.insertPoint({ x: 20, y: 50 });
    const tooClose = traceStreamline(sampler({ angle: 0, speed: 1 }), { x: 10, y: 50 }, {
      bounds,
      growthDir: 'forward',
      stepSize: 10,
      proximity,
      dTest: 1,
    });
    expect(tooClose.termination.forward).toBe('tooClose');

    const callbacks: TraceCallbacks<number> = {
      shouldStop: () => 'collision',
      samplePoint: (point) => point.x,
    };
    const stopped = traceStreamline(sampler({ angle: 0, speed: 1 }), { x: 10, y: 50 }, {
      bounds,
      growthDir: 'forward',
      stepSize: 10,
    }, callbacks);
    expect(stopped.termination.forward).toBe('collision');
    expect(stopped.samples).toEqual([10]);
  });

  it('returns typed samples aligned to points', () => {
    const line = traceStreamline(sampler({ angle: 0, speed: 1 }), { x: 10, y: 50 }, {
      bounds,
      growthDir: 'forward',
      stepSize: 10,
      maxLength: 20,
    }, {
      samplePoint: (point) => ({ x: point.x }),
    });

    expect(line.samples).toHaveLength(line.points.length);
    expect(line.samples[0]).toEqual({ x: 10 });
    expect(line.samples[2]).toEqual({ x: 30 });
  });

  it('returns an empty sampled streamline when the seed sample is singular', () => {
    const line = traceStreamline(sampler({ angle: Number.NaN, speed: 1 }), { x: 10, y: 50 }, {
      bounds,
      growthDir: 'forward',
      stepSize: 10,
      maxLength: 20,
    }, {
      samplePoint: (point) => ({ x: point.x }),
    });

    expect(line.points).toEqual([]);
    expect(line.samples).toEqual([]);
    expect(line.seedIndex).toBe(0);
    expect(line.length).toBe(0);
    expect(line.termination).toEqual({ forward: 'singularity', backward: 'singularity' });
  });

  it('applies integration modifiers and detects loops', () => {
    const quantized = traceStreamline(sampler({ angle: 0.6, speed: 1 }), { x: 10, y: 10 }, {
      bounds,
      growthDir: 'forward',
      stepSize: 5,
      maxSteps: 1,
      modifiers: { ...defaultIntegrationModifiers(), quantizeSteps: 4 },
    });
    expect(quantized.points[1]?.travelAngle).toBeCloseTo(Math.PI / 4);

    const squareLoop: FieldSampler = {
      sample: (x, y) => {
        if (y <= 50 && x < 70) return { angle: 0, speed: 1 };
        if (x >= 70 && y < 70) return { angle: Math.PI / 2, speed: 1 };
        if (y >= 70 && x > 50) return { angle: Math.PI, speed: 1 };
        return { angle: -Math.PI / 2, speed: 1 };
      },
    };
    const loop = traceStreamline(squareLoop, { x: 50, y: 50 }, {
      bounds,
      growthDir: 'forward',
      stepSize: 10,
      maxSteps: 20,
      detectLoops: true,
    });
    expect(loop.termination.forward).toBe('loop');
  });

  it('adapts ComputedField inputs through samplerFromComputedField', () => {
    const field = buildField(() => ({ angle: 0, speed: 1 }), 100, 100, 10);
    const direct = samplerFromComputedField(field).sample(5, 5);
    const line = traceStreamline(field, { x: 10, y: 50 }, {
      bounds,
      growthDir: 'forward',
      stepSize: 10,
      maxLength: 10,
    });

    expect(direct.angle).toBeCloseTo(0);
    expect(line.points.map((p) => p.x)).toEqual([10, 20]);
  });
});
