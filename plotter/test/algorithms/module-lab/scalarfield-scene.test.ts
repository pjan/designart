import { describe, expect, it } from 'vitest';
import { createModuleLabParams, type ModuleLabScalarFieldType } from '../../../src/lib/algorithms/module-lab/params.ts';
import { buildScalarfieldScene } from '../../../src/lib/algorithms/module-lab/scenes/scalarfield-scene.ts';

describe('module-lab scalarfield scene', () => {
  const fieldTypes: readonly ModuleLabScalarFieldType[] = [
    'perlin',
    'value',
    'white',
    'linearGradient',
    'radialGradient',
    'angularGradient',
    'distance',
    'sdfCircle',
    'sdfPolygon',
    'formula',
    'transformedNoise',
    'composite',
  ];

  it.each(fieldTypes)('builds deterministic scene data for %s', (fieldType) => {
    const params = createModuleLabParams();
    params.canvasWidth = 128;
    params.canvasHeight = 128;
    params.scalarfield.resolution = 32;
    params.scalarfield.fieldType = fieldType;
    const scene = buildScalarfieldScene(params);

    expect(scene.raster.width).toBe(32);
    expect(scene.raster.height).toBe(32);
    expect(scene.stats.count).toBeGreaterThan(0);
    expect(Number.isFinite(scene.stats.mean)).toBe(true);
  });

  it('can disable contour and gradient overlays', () => {
    const params = createModuleLabParams();
    params.scalarfield.contourEnabled = false;
    params.scalarfield.gradientEnabled = false;
    const scene = buildScalarfieldScene(params);

    expect(scene.contours).toHaveLength(0);
    expect(scene.gradients).toHaveLength(0);
  });
});
