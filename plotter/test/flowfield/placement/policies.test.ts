import { describe, expect, it } from 'vitest';
import { placeStreamlines } from '../../../src/lib/flowfield/placement/policies.ts';
import type { FieldSampler } from '../../../src/lib/flowfield/streamline.ts';
import type { Rect } from '../../../src/lib/geometry';

const bounds: Rect = { x: 0, y: 0, width: 100, height: 100 };
const sampler: FieldSampler = { sample: () => ({ angle: 0, speed: 1 }) };
const seeds = [
  { x: 10, y: 20 },
  { x: 12, y: 20 },
  { x: 10, y: 50 },
  { x: 10, y: 80 },
];

describe('placeStreamlines', () => {
  it('acceptAll traces every seed', () => {
    const lines = placeStreamlines({
      sampler,
      seeds,
      traceConfig: { bounds, growthDir: 'forward', stepSize: 10, maxLength: 20 },
      policy: { type: 'acceptAll', dSep: 20 },
    });
    expect(lines).toHaveLength(seeds.length);
  });

  it('randomReject rejects nearby seeds', () => {
    const lines = placeStreamlines({
      sampler,
      seeds,
      traceConfig: { bounds, growthDir: 'forward', stepSize: 10, maxLength: 20 },
      policy: { type: 'randomReject', dSep: 20 },
    });
    expect(lines.length).toBeLessThan(seeds.length);
  });

  it('occupancyMask uses coarse cell occupancy distinct from distance rejection', () => {
    const lines = placeStreamlines({
      sampler,
      seeds: [{ x: 10, y: 10 }, { x: 29, y: 10 }, { x: 31, y: 10 }],
      traceConfig: { bounds, growthDir: 'forward', stepSize: 5, maxLength: 5 },
      policy: { type: 'occupancyMask', dSep: 20 },
    });
    expect(lines.map((line) => line.seed.x)).toEqual([10, 29]);
  });

  it('longestOfK and farthestPoint are deterministic', () => {
    const context = {
      sampler,
      seeds,
      traceConfig: { bounds, growthDir: 'forward' as const, stepSize: 10, maxLength: 20 },
      policy: { type: 'longestOfK' as const, dSep: 20, k: 2 },
    };
    expect(placeStreamlines(context).map((line) => line.seed)).toEqual(placeStreamlines(context).map((line) => line.seed));

    const farthest = placeStreamlines({ ...context, policy: { type: 'farthestPoint', dSep: 20 } });
    expect(farthest.length).toBeGreaterThan(0);
    expect(farthest[0]?.seed).toEqual(seeds[0]);
  });

  it('jobardLefer fills a constant field with neighbouring streamlines', () => {
    const lines = placeStreamlines({
      sampler,
      seeds: [{ x: 10, y: 50 }],
      traceConfig: { bounds, growthDir: 'forward', stepSize: 10, maxLength: 80 },
      policy: { type: 'jobardLefer', dSep: 20, maxStreamlines: 4, minLength: 10 },
    });
    expect(lines.length).toBeGreaterThan(1);
  });

  it('jobardLefer accepts multiple initial seed streamlines', () => {
    const lines = placeStreamlines({
      sampler,
      seeds: [{ x: 10, y: 20 }, { x: 10, y: 80 }],
      traceConfig: { bounds, growthDir: 'forward', stepSize: 10, maxLength: 20 },
      policy: { type: 'jobardLefer', dSep: 20, maxStreamlines: 2, minLength: 10 },
    });

    expect(lines.map((line) => line.seed)).toEqual([{ x: 10, y: 20 }, { x: 10, y: 80 }]);
  });

  it('hierarchical places multiple passes', () => {
    const lines = placeStreamlines({
      sampler,
      seeds,
      traceConfig: { bounds, growthDir: 'forward', stepSize: 10, maxLength: 20 },
      policy: { type: 'hierarchical', dSep: 10, hierarchyLevels: 2 },
    });
    expect(lines.length).toBeGreaterThan(0);
  });
});
