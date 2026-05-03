import { describe, expect, it } from 'vitest';
import { buildField } from '../../../src/lib/flowfield/evaluate.ts';
import { buildImportanceMap } from '../../../src/lib/flowfield/placement/importance.ts';
import type { Rect } from '../../../src/lib/geometry';
import { rasterizeScalarField, scalarFieldFromSampler } from '../../../src/lib/scalarfield';

const bounds: Rect = { x: 0, y: 0, width: 100, height: 100 };

describe('buildImportanceMap', () => {
  it('builds none and density maps', () => {
    const none = buildImportanceMap({ type: 'none' }, bounds, 4, 4);
    expect([...none.values].every((value) => value === 1)).toBe(true);

    const density = buildImportanceMap({
      type: 'densityMap',
      raster: {
        width: 2,
        height: 2,
        values: new Float32Array([0, 1, 0.5, 0.25]),
        domain: bounds,
      },
      normalize: 'none',
    }, bounds, 2, 2);
    expect([...density.values]).toEqual([0, 1, 0.5, 0.25]);
  });

  it('builds speed and inverse speed maps', () => {
    const field = buildField((x) => ({ angle: 0, speed: x }), 100, 100, 10);
    const speed = buildImportanceMap({ type: 'speed', field }, bounds, 4, 4);
    const inverse = buildImportanceMap({ type: 'inverseSpeed', field }, bounds, 4, 4);

    expect(speed.values[0]).toBeCloseTo(0);
    expect(speed.values[3]).toBeCloseTo(1);
    expect(inverse.values[0]).toBeCloseTo(1);
    expect(inverse.values[3]).toBeCloseTo(0);
  });

  it('distinguishes vorticity and divergence and computes coherence', () => {
    const vortex = buildField((x, y) => ({ angle: Math.atan2(y - 50, x - 50) + Math.PI / 2, speed: 1 }), 100, 100, 10);
    const vorticity = buildImportanceMap({ type: 'vorticity', field: vortex }, bounds, 5, 5);
    const divergence = buildImportanceMap({ type: 'divergence', field: vortex }, bounds, 5, 5);
    const absDivergence = buildImportanceMap({ type: 'absDivergence', field: vortex }, bounds, 5, 5);
    const coherence = buildImportanceMap({ type: 'fieldCoherence', field: vortex }, bounds, 5, 5);

    expect(Math.max(...vorticity.values)).toBeGreaterThan(0);
    expect([...vorticity.values]).not.toEqual([...divergence.values]);
    expect(Math.max(...absDivergence.values)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...coherence.values)).toBeGreaterThan(0);
  });

  it('keeps entropy distinct from local coherence for multimodal neighborhoods', () => {
    const crossFlow = buildField((x, y) => {
      if (x < 50 && y < 50) return { angle: 0, speed: 1 };
      if (x >= 50 && y < 50) return { angle: Math.PI, speed: 1 };
      if (x < 50 && y >= 50) return { angle: Math.PI / 2, speed: 1 };
      return { angle: -Math.PI / 2, speed: 1 };
    }, 100, 100, 10);

    const coherence = buildImportanceMap({
      type: 'fieldCoherence',
      field: crossFlow,
      normalize: 'none',
      neighbourhoodRadius: 20,
    }, bounds, 3, 3);
    const entropy = buildImportanceMap({
      type: 'entropy',
      field: crossFlow,
      normalize: 'none',
      neighbourhoodRadius: 20,
    }, bounds, 3, 3);

    expect([...entropy.values]).not.toEqual([...coherence.values]);
    expect(entropy.values[4]).toBeGreaterThan(0);
  });

  it('bilinearly samples raster values', () => {
    const raster = buildImportanceMap({
      type: 'densityMap',
      raster: {
        width: 2,
        height: 2,
        values: new Float32Array([0, 1, 1, 0]),
        domain: bounds,
      },
      normalize: 'none',
    }, bounds, 2, 2);

    expect(raster.sample(50, 50)).toBeCloseTo(0.5);
  });

  it('samples shared scalar fields for density maps', () => {
    const field = scalarFieldFromSampler(
      (x) => x / 100,
      { kind: 'formula', rangeKind: 'unit', label: 'density scalar' },
    );
    const density = buildImportanceMap({
      type: 'densityMap',
      scalarField: field,
      normalize: 'none',
    }, bounds, 3, 1);

    expect([...density.values]).toEqual([0, 0.5, 1]);
  });

  it('accepts raster data produced by scalarfield rasterization', () => {
    const field = scalarFieldFromSampler(
      (x, y) => (x + y) / 200,
      { kind: 'formula', rangeKind: 'unit', label: 'rasterized density' },
    );
    const rasterData = rasterizeScalarField(field, bounds, 2, 2);
    const density = buildImportanceMap({
      type: 'densityMap',
      raster: rasterData,
      normalize: 'none',
    }, bounds, 2, 2);

    expect(density.values[0]).toBeCloseTo(0);
    expect(density.values[3]).toBeCloseTo(1);
  });

  it('supports custom and sdf distance maps', () => {
    const custom = buildImportanceMap({ type: 'custom', fn: (x) => x, normalize: 'minMax' }, bounds, 2, 1);
    expect(custom.values[0]).toBeCloseTo(0);
    expect(custom.values[1]).toBeCloseTo(1);

    const sdf = buildImportanceMap({
      type: 'sdfDistance',
      obstacles: [{ sdf: (x, y) => Math.hypot(x - 50, y - 50) - 10, centroid: { x: 50, y: 50 }, boundingRadius: 10, influenceDistance: 10, hardness: 1, spin: 0 }],
    }, bounds, 3, 3);
    expect(sdf.values[4]).toBe(0);
  });
});
