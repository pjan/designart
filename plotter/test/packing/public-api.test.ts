import { describe, expect, it } from 'vitest';
import * as packing from '../../src/lib/packing';

describe('packing public API', () => {
  it('exports V1 packing functions', () => {
    expect(typeof packing.packCircles).toBe('function');
    expect(typeof packing.packCirclesInCircle).toBe('function');
    expect(typeof packing.sdfBubblePacking).toBe('function');
    expect(typeof packing.packCirclesInPolygon).toBe('function');
    expect(typeof packing.packCircleSiblings).toBe('function');
    expect(typeof packing.encloseCircles).toBe('function');
    expect(typeof packing.circlePackingCoverage).toBe('function');
  });
});
