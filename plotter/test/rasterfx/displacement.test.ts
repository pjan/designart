import { describe, expect, it } from 'vitest';
import {
  applyDisplacement,
  applyScanPassDisplacement,
  applyWaveDisplacement,
} from '../../src/lib/rasterfx';
import { byteAt, gradientXBuffer } from './helpers';

describe('rasterfx displacement', () => {
  it('keeps identity displacement byte-identical and preserves input', () => {
    const input = gradientXBuffer(3, 1);
    const out = applyDisplacement(input, { field: () => ({ x: 0, y: 0 }), interpolation: 'nearest' });
    expect(out.data).toEqual(input.data);
    expect(out.data).not.toBe(input.data);
  });

  it('applies integer and half-pixel source offsets', () => {
    const input = gradientXBuffer(3, 1);
    const shifted = applyDisplacement(input, {
      field: () => ({ x: 1, y: 0 }),
      interpolation: 'nearest',
      edge: 'clamp',
    });
    expect(byteAt(shifted, 0, 0)).toBe(byteAt(input, 1, 0));

    const half = applyDisplacement(input, {
      field: () => ({ x: 0.5, y: 0 }),
      interpolation: 'bilinear',
      edge: 'clamp',
    });
    expect(byteAt(half, 0, 0)).toBeCloseTo(64, 0);
  });

  it('throws on non-finite fields and supports helper displacements', () => {
    const input = gradientXBuffer(4, 2);
    expect(() => applyDisplacement(input, { field: () => ({ x: Number.NaN, y: 0 }) })).toThrow();
    expect(applyScanPassDisplacement(input, { direction: 'x', amount: 1 }).data).toHaveLength(input.data.length);
    expect(applyWaveDisplacement(input, { amplitude: 1, wavelength: 4 }).data).toHaveLength(input.data.length);
  });
});
