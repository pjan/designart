import { describe, expect, it } from 'vitest';
import * as materials from '../../src/lib/materials';

describe('materials public API', () => {
  it('exports core module functions', () => {
    expect(typeof materials.createRgbaBuffer).toBe('function');
    expect(typeof materials.applyMaterialTransform).toBe('function');
    expect(typeof materials.applyGrain).toBe('function');
    expect(typeof materials.applyHalftone).toBe('function');
    expect(typeof materials.speckleMarks).toBe('function');
    expect(typeof materials.createMaterialNoiseCache).toBe('function');
  });
});
