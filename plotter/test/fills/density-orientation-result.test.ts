import { describe, expect, it } from 'vitest';
import {
  acceptFillDensity,
  emptyFillResult,
  fillLineResult,
  fillPointResult,
  mergeFillResults,
  sampleFillDensity,
  sampleFillOrientation,
} from '../../src/lib/fills';
import { createRandomStream } from '../../src/lib/random';
import { scalarFieldFromSampler } from '../../src/lib/scalarfield';

describe('fill density, orientation, and result helpers', () => {
  it('samples and accepts fill density sources deterministically', () => {
    expect(sampleFillDensity({ type: 'constant', value: 2 }, { x: 0, y: 0 })).toBe(1);

    const field = scalarFieldFromSampler((x) => x, { kind: 'formula', rangeKind: 'unit' });
    const source = { type: 'scalarField' as const, field, min: 2, max: 6 };
    expect(sampleFillDensity(source, { x: 4, y: 0 })).toBeCloseTo(0.5);
    expect(sampleFillDensity({ ...source, invert: true }, { x: 4, y: 0 })).toBeCloseTo(0.5);
    expect(sampleFillDensity({ ...source, min: 4, max: 4 }, { x: 4, y: 0 })).toBe(1);
    expect(acceptFillDensity({ type: 'constant', value: 1 }, { x: 0, y: 0 }, createRandomStream(1, 'fills-density'))).toBe(true);
    expect(acceptFillDensity({ type: 'constant', value: 0 }, { x: 0, y: 0 }, createRandomStream(1, 'fills-density'))).toBe(false);
  });

  it('samples fill orientation sources with fallbacks', () => {
    expect(sampleFillOrientation({ type: 'angle', angle: Math.PI }, { x: 0, y: 0 })).toBe(Math.PI);

    const field = scalarFieldFromSampler((x) => x, { kind: 'formula', rangeKind: 'unit' });
    expect(sampleFillOrientation({ type: 'scalarGradient', field, epsilon: 1 }, { x: 10, y: 10 })).toBeCloseTo(0);
    expect(sampleFillOrientation({ type: 'vectorField', sampler: { sample: () => ({ angle: Math.PI / 2, speed: 1 }) } }, { x: 0, y: 0 })).toBeCloseTo(Math.PI / 2);
    expect(sampleFillOrientation({ type: 'vectorField', sampler: { sample: () => ({ angle: Number.NaN, speed: 1 }) } }, { x: 0, y: 0 })).toBe(0);
  });

  it('creates and merges fill results by output channel', () => {
    expect(emptyFillResult()).toEqual({
      lines: [],
      points: [],
      marks: [],
      tiles: [],
      stats: { generated: 0, accepted: 0, rejected: 0, clipped: 0, fragments: 0 },
    });

    const line = fillLineResult([{ points: [{ x: 0, y: 0 }, { x: 1, y: 0 }] }]);
    const point = fillPointResult([{ point: { x: 1, y: 1 }, radius: 2 }]);
    const merged = mergeFillResults([line, point]);

    expect(merged.lines).toHaveLength(1);
    expect(merged.points).toHaveLength(1);
    expect(merged.stats.accepted).toBe(2);
  });
});
