import { describe, expect, expectTypeOf, it } from 'vitest';
import * as fills from '../../src/lib/fills';
import type {
  FillLayerRecipe,
  FillPatternConfig,
  FillPatternKind,
  MaterialMarkFillKind,
  StippleMethod,
} from '../../src/lib/fills';

type FunctionKeys<T> = {
  [K in keyof T]-?: T[K] extends (...args: never[]) => unknown ? K : never;
}[keyof T];

describe('fills public API', () => {
  it('exports the stable fills surface constants', () => {
    expect(fills.FILL_CATALOG_STATUSES).toEqual([
      'IMPLEMENTED',
      'LIGHT_EXTENSION',
      'HEAVY_EXTENSION',
      'OWNER_EXTERNAL',
    ]);
    expect(fills.FILL_REGION_KINDS).toEqual([
      'rect',
      'aabb',
      'circle',
      'polygon',
      'scalarMask',
    ]);
    expect(fills.STIPPLE_METHODS).toEqual([
      'weightedRejection',
      'poisson',
      'variablePoisson',
      'bestCandidate',
      'r2',
      'jitteredR2',
    ]);
    expect(fills.TILE_LATTICES).toEqual(['grid', 'hex', 'r2', 'phyllotaxis']);
    expect(fills.MATERIAL_MARK_FILL_KINDS).toEqual([
      'speckle',
      'microdot',
      'sparkle',
      'scratch',
      'streak',
      'ring',
      'particleTrail',
    ]);
    expect(fills.FILL_PATTERN_KINDS).toEqual([
      'hatch',
      'crossHatch',
      'stipple',
      'stripe',
      'tile',
      'contour',
      'flowHatch',
      'materialMarks',
    ]);
  });

  it('exports the fills generator surface', () => {
    expect(typeof fills.acceptFillDensity).toBe('function');
    expect(typeof fills.clipSegmentToFillRegion).toBe('function');
    expect(typeof fills.clipPolylineToFillRegion).toBe('function');
    expect(typeof fills.emptyFillResult).toBe('function');
    expect(typeof fills.fillLineResult).toBe('function');
    expect(typeof fills.fillPointResult).toBe('function');
    expect(typeof fills.fillRegionBounds).toBe('function');
    expect(typeof fills.fillRegionContains).toBe('function');
    expect(typeof fills.fillRegionOutline).toBe('function');
    expect(typeof fills.fillTileResult).toBe('function');
    expect(typeof fills.generateContourFill).toBe('function');
    expect(typeof fills.generateCrossHatchFill).toBe('function');
    expect(typeof fills.generateFill).toBe('function');
    expect(typeof fills.generateFlowHatchFill).toBe('function');
    expect(typeof fills.generateHatchFill).toBe('function');
    expect(typeof fills.generateStippleFill).toBe('function');
    expect(typeof fills.generateStripeFill).toBe('function');
    expect(typeof fills.generateTileFill).toBe('function');
    expect(typeof fills.marchingSquaresSegments).toBe('function');
    expect(typeof fills.mergeFillResults).toBe('function');
    expect(typeof fills.sampleFillDensity).toBe('function');
    expect(typeof fills.sampleFillOrientation).toBe('function');
  });

  it('keeps live unions limited to implemented v1 variants', () => {
    expectTypeOf<Extract<StippleMethod, 'weightedVoronoi'>>().toEqualTypeOf<never>();
    expectTypeOf<Extract<MaterialMarkFillKind, 'washBlob' | 'pigment'>>().toEqualTypeOf<never>();
    expectTypeOf<Extract<FillPatternKind, 'exampleHatch' | 'voronoiStipple'>>().toEqualTypeOf<never>();
  });

  it('keeps config objects as serializable data records', () => {
    expectTypeOf<FunctionKeys<FillPatternConfig>>().toEqualTypeOf<never>();
    expectTypeOf<FunctionKeys<FillLayerRecipe>>().toEqualTypeOf<never>();

    const pattern = {
      kind: 'hatch',
      options: {
        angle: Math.PI / 4,
        spacing: 18,
      },
    } satisfies FillPatternConfig<{ angle: number; spacing: number }>;

    const layer = {
      id: 'base-hatch',
      pattern,
      opacity: 0.8,
      role: 'ink',
    } satisfies FillLayerRecipe;

    expect(JSON.parse(JSON.stringify(pattern))).toEqual(pattern);
    expect(JSON.parse(JSON.stringify(layer))).toEqual(layer);
  });
});
