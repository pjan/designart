import { describe, expect, it } from 'vitest';
import * as rasterfx from '../../src/lib/rasterfx';

describe('rasterfx public api', () => {
  it('exports core functions', () => {
    expect(typeof rasterfx.createRgbaBuffer).toBe('function');
    expect(typeof rasterfx.sampleBilinear).toBe('function');
    expect(typeof rasterfx.applyDisplacement).toBe('function');
    expect(typeof rasterfx.applyRgbSplit).toBe('function');
    expect(typeof rasterfx.applyPixelSort).toBe('function');
    expect(typeof rasterfx.applyVoronoiFilter).toBe('function');
    expect(typeof rasterfx.rasterChunks).toBe('function');
  });
});
