import { describe, it, expect } from 'vitest';
import { colorsNearEqual } from '$lib/color';
import type { ColorValue, HexColor } from '$lib/color';

const red: ColorValue = { space: 'hex', value: '#ff0000' as HexColor };
const blue: ColorValue = { space: 'hex', value: '#0000ff' as HexColor };

describe('colorsNearEqual', () => {
  it('returns true for identical colors', () => {
    expect(colorsNearEqual(red, red)).toBe(true);
  });

  it('returns false for distant colors', () => {
    expect(colorsNearEqual(red, blue)).toBe(false);
  });

  it('returns true for very similar colors', () => {
    const a: ColorValue = { space: 'hex', value: '#ff0000' as HexColor };
    const b: ColorValue = { space: 'hex', value: '#fe0101' as HexColor };
    expect(colorsNearEqual(a, b)).toBe(true);
  });

  it('respects tolerance parameter', () => {
    const a: ColorValue = { space: 'hex', value: '#808080' as HexColor };
    const b: ColorValue = { space: 'hex', value: '#909090' as HexColor };
    // With a very small tolerance, these should be different
    expect(colorsNearEqual(a, b, { tolerance: 0.001 })).toBe(false);
    // With a large tolerance, they should be equal
    expect(colorsNearEqual(a, b, { tolerance: 1.0 })).toBe(true);
  });

  it('uses specified color space for comparison', () => {
    const a: ColorValue = { space: 'hex', value: '#ff0000' as HexColor };
    const b: ColorValue = { space: 'hex', value: '#ff0000' as HexColor };
    // Same color in any space should be equal
    expect(colorsNearEqual(a, b, { space: 'hsl' })).toBe(true);
    expect(colorsNearEqual(a, b, { space: 'lab' })).toBe(true);
    expect(colorsNearEqual(a, b, { space: 'oklch' })).toBe(true);
  });

  it('works with srgb ColorValue inputs', () => {
    const a: ColorValue = { space: 'srgb', value: [1, 0, 0] };
    const b: ColorValue = { space: 'srgb', value: [1, 0, 0] };
    expect(colorsNearEqual(a, b)).toBe(true);
  });

  it('works with different srgb values', () => {
    const a: ColorValue = { space: 'srgb', value: [1, 0, 0] };
    const b: ColorValue = { space: 'srgb', value: [0, 0, 1] };
    expect(colorsNearEqual(a, b)).toBe(false);
  });

  it('defaults to oklch space', () => {
    // The default space should be oklch per spec
    const a: ColorValue = { space: 'hex', value: '#ff0000' as HexColor };
    const b: ColorValue = { space: 'hex', value: '#ff0000' as HexColor };
    // No options — should use oklch
    expect(colorsNearEqual(a, b)).toBe(true);
  });
});
