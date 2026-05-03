import { describe, expect, it } from 'vitest';
import { buildField } from '../../../src/lib/flowfield/evaluate.ts';
import {
  analyzeCriticalPoints,
  analyzeDominantFlow,
  generateStreamlines,
  normalizeStreamlinePlacementConfig,
} from '../../../src/lib/flowfield/placement/index.ts';
import {
  blueNoiseSeedsPreset,
  denseParallelBandsPreset,
  evenlySpacedStreamlinesPreset,
  fiberBundlePreset,
  hierarchicalPreset,
  topographicContourPreset,
} from '../../../src/lib/flowfield/placement/presets.ts';
import { scalarFieldFromSampler } from '../../../src/lib/scalarfield';
import { TestRng } from '../../sampling/helpers.ts';

const bounds = { x: 0, y: 0, width: 100, height: 100 };

describe('generateStreamlines', () => {
  it('generates blue-noise-style streamlines', () => {
    const rng = new TestRng();
    const lines = generateStreamlines({ sample: () => ({ angle: 0, speed: 1 }) }, {
      bounds,
      generator: { type: 'poissonDisk', bounds, spacing: 20, count: 8, rng },
      policy: { type: 'randomReject', dSep: 20 },
      integration: { bounds, growthDir: 'forward', stepSize: 10, maxLength: 20 },
      rng,
      ...blueNoiseSeedsPreset(20),
    });
    expect(lines.length).toBeGreaterThan(0);
  });

  it('supports Jobard-Lefer and hierarchical presets as config fragments', () => {
    const rng = new TestRng();
    const base = {
      bounds,
      generator: { type: 'poissonDisk' as const, bounds, spacing: 20, count: 4, rng },
      integration: { bounds, growthDir: 'forward' as const, stepSize: 10, maxLength: 80 },
      rng,
    };
    const even = generateStreamlines({ sample: () => ({ angle: 0, speed: 1 }) }, {
      ...base,
      policy: { type: 'jobardLefer', dSep: 20, maxStreamlines: 4 },
      ...evenlySpacedStreamlinesPreset(20),
    });
    const hierarchical = generateStreamlines({ sample: () => ({ angle: 0, speed: 1 }) }, {
      ...base,
      policy: { type: 'hierarchical', dSep: 20 },
      ...hierarchicalPreset(20, 2),
    });
    expect(even.length).toBeGreaterThan(0);
    expect(hierarchical.length).toBeGreaterThan(0);
  });

  it('returns pure preset config objects', () => {
    const runtime = { bounds, rng: new TestRng() };
    expect(fiberBundlePreset(runtime, { dSep: 10, clusterSize: 4 }).policy?.type).toBe('randomReject');
    expect(fiberBundlePreset(runtime, { dSep: 10, clusterSize: 1 }).policy?.type).toBe('jobardLefer');
    expect(fiberBundlePreset(runtime, { dSep: 10 }).generator?.bounds).toBe(bounds);
    expect(fiberBundlePreset(runtime, { dSep: 10 }).generator?.rng).toBe(runtime.rng);
    expect(topographicContourPreset(runtime, {
      contourField: scalarFieldFromSampler(
        () => 0.5,
        { kind: 'formula', rangeKind: 'unit', label: 'contour' },
      ),
    }).generator?.type)
      .toBe('contour');
    expect(denseParallelBandsPreset(runtime, { dSep: 10 }).generator?.bounds).toBe(bounds);
  });

  it('uses configured importance resolution', () => {
    const sampled: Array<[number, number]> = [];
    const rng = new TestRng();
    generateStreamlines({ sample: () => ({ angle: 0, speed: 1 }) }, {
      bounds,
      generator: { type: 'random', bounds, count: 0, rng },
      importance: {
        type: 'custom',
        fn: (x, y) => {
          sampled.push([x, y]);
          return 1;
        },
      },
      importanceResolution: { cols: 3, rows: 2 },
      policy: { type: 'acceptAll', dSep: 10 },
      integration: { bounds, growthDir: 'forward', stepSize: 10, maxLength: 10 },
      rng,
    });

    expect(sampled).toHaveLength(6);
  });

  it('normalizes placement defaults without mutating runtime objects', () => {
    const rng = new TestRng();
    const config = {
      bounds,
      generator: { type: 'random' as const, bounds, count: 0, rng },
      policy: { type: 'randomReject' as const, dSep: 20 },
      integration: { bounds, growthDir: 'forward' as const, stepSize: 10, maxLength: 10 },
      rng,
    };
    const normalized = normalizeStreamlinePlacementConfig(config);

    expect(normalized.importanceResolution).toEqual({ cols: 48, rows: 48 });
    expect(normalized.policy.dTest).toBe(10);
    expect((config.policy as { dTest?: number }).dTest).toBeUndefined();
  });

  it('analyzes dominant flow and critical points', () => {
    const field = buildField(() => ({ angle: Math.PI / 2, speed: 1 }), 100, 100, 10);
    expect(analyzeDominantFlow(field)).toBeCloseTo(Math.PI / 2);
    const stagnant = buildField(() => ({ angle: 0, speed: 0 }), 100, 100, 10);
    expect(analyzeCriticalPoints(stagnant, bounds, 5, 5).length).toBeGreaterThan(0);
    const source = {
      sample: (x: number, y: number) => {
        const dx = x - 50;
        const dy = y - 50;
        const speed = Math.hypot(dx, dy) / 100;
        return { angle: Math.atan2(dy, dx), speed };
      },
    };
    expect(analyzeCriticalPoints(source, bounds, 5, 5)[0]?.type).toBe('source');
  });
});
