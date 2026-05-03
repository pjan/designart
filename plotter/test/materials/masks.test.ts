import { describe, expect, it } from 'vitest';
import { constantMask, linearMask, radialMask, rasterizeMaterialMask } from '../../src/lib/materials';

describe('materials masks', () => {
  it('samples constant, radial, and linear masks', () => {
    expect(constantMask(2).sample(0, 0)).toBe(1);
    expect(radialMask({ center: { x: 0, y: 0 }, radius: 10 }).sample(0, 0)).toBeCloseTo(1);
    expect(linearMask({ from: { x: 0, y: 0 }, to: { x: 10, y: 0 } }).sample(5, 0)).toBeCloseTo(0.5);
  });

  it('rasterizes masks over AABB bounds', () => {
    const raster = rasterizeMaterialMask(linearMask({ from: { x: 0, y: 0 }, to: { x: 10, y: 0 } }), {
      width: 3,
      height: 2,
      bounds: { minX: 0, minY: 0, maxX: 10, maxY: 10 },
    });
    expect(raster.values).toHaveLength(6);
    expect(raster.sample(10, 5)).toBeCloseTo(1);
  });
});
