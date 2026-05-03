import { describe, expect, it } from 'vitest';
import {
  createScalarField,
  rasterizeScalarField,
  sampleConfig,
  sampleRaster,
} from '../../src/lib/scalarfield';

describe('scalar field construction and sampling', () => {
  it('constructs every public scalar field config variant', () => {
    const configs = [
      { type: 'constant' as const, value: 0.25 },
      { type: 'linearGradient' as const, from: { x: 0, y: 0 }, to: { x: 10, y: 0 } },
      { type: 'radialGradient' as const, center: { x: 0, y: 0 }, radius: 10 },
      { type: 'angularGradient' as const, center: { x: 0, y: 0 } },
      { type: 'distance' as const, point: { x: 0, y: 0 } },
      { type: 'noise' as const, noiseType: 'white' as const, seed: 1 },
      { type: 'noise' as const, noiseType: 'value' as const, seed: 1 },
      { type: 'noise' as const, noiseType: 'perlin' as const, seed: 1 },
      { type: 'noise' as const, noiseType: 'improvedPerlin' as const, seed: 1 },
      {
        type: 'transform' as const,
        source: { type: 'constant' as const, value: 0.25 },
        transforms: [{ type: 'invert' as const }],
      },
      {
        type: 'composite' as const,
        op: 'add' as const,
        sources: [
          { type: 'constant' as const, value: 0.25 },
          { type: 'constant' as const, value: 0.5 },
        ],
      },
      {
        type: 'raster' as const,
        width: 2,
        height: 2,
        values: [0, 1, 1, 0],
        domain: { x: 0, y: 0, width: 10, height: 10 },
      },
      {
        type: 'sdf' as const,
        shape: { type: 'circle' as const, center: { x: 0, y: 0 }, radius: 10 },
      },
      { type: 'formula' as const, expression: 'x + y', outputRange: 'unbounded' as const },
    ];

    for (const config of configs) {
      expect(() => createScalarField(config)).not.toThrow();
    }
  });

  it('samples analytic scalar fields', () => {
    expect(sampleConfig({ type: 'constant', value: 0.25 }, 100, 200)).toBe(0.25);

    const radial = createScalarField({
      type: 'radialGradient',
      center: { x: 0, y: 0 },
      radius: 10,
      innerValue: 1,
      outerValue: 0,
    });

    expect(radial.sample(0, 0)).toBe(1);
    expect(radial.sample(10, 0)).toBe(0);
  });

  it('supports runtime-dependent formula fields explicitly', () => {
    const field = createScalarField(
      {
        type: 'formula',
        expression: 'field("base", x, y) + sampler("offset", x, y, z)',
        outputRange: 'unbounded',
        usesZ: true,
      },
      {
        fields: new Map([
          ['base', createScalarField({ type: 'constant', value: 3 })],
        ]),
        customSamplers: new Map([
          ['offset', (_x, _y, z = 0) => z + 2],
        ]),
      },
    );

    expect(field.sample(0, 0, 4)).toBe(9);
  });

  it('rasterizes and samples raster scalar fields', () => {
    const field = createScalarField({
      type: 'linearGradient',
      from: { x: 0, y: 0 },
      to: { x: 10, y: 0 },
    });
    const raster = rasterizeScalarField(field, { x: 0, y: 0, width: 10, height: 10 }, 2, 2);

    expect(raster.values).toHaveLength(4);
    expect(sampleRaster(raster, 0, 0)).toBeCloseTo(0, 12);
    expect(sampleRaster(raster, 10, 0)).toBeCloseTo(1, 12);
    expect(sampleRaster(raster, 5, 0)).toBeCloseTo(0.5, 12);
  });

  it('wraps geometry SDFs as scalar fields', () => {
    const field = createScalarField({
      type: 'sdf',
      shape: { type: 'circle', center: { x: 0, y: 0 }, radius: 10 },
    });

    expect(field.sample(0, 0)).toBeCloseTo(-10, 12);
    expect(field.sample(10, 0)).toBeCloseTo(0, 12);
    expect(field.sample(20, 0)).toBeCloseTo(10, 12);
  });
});
