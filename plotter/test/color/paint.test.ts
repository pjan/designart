import { describe, it, expect } from 'vitest';
import { DEFAULT_PIGMENT_TABLE, paintPigmentMap, mixWithWhitePigment, mixWithBlackPigment } from '$lib/color';
import type { ColorValue, HexColor } from '$lib/color';

const mid: ColorValue = { space: 'hex', value: '#808080' as HexColor };

describe('DEFAULT_PIGMENT_TABLE', () => {
  it('has 13 entries', () => {
    expect(DEFAULT_PIGMENT_TABLE).toHaveLength(13);
  });

  it('each entry has id, name, hex', () => {
    for (const entry of DEFAULT_PIGMENT_TABLE) {
      expect(entry.id).toBeTruthy();
      expect(entry.name).toBeTruthy();
      expect(entry.hex).toMatch(/^#[0-9a-fA-F]{6}$/);
    }
  });
});

describe('paintPigmentMap', () => {
  it('returns a hex color', () => {
    const result = paintPigmentMap({ space: 'hex', value: '#ff0000' as HexColor });
    expect(result).toMatch(/^#[0-9a-fA-F]{6}$/);
  });

  it('maps exact pigment input to that pigment', () => {
    const cadmiumRed: ColorValue = { space: 'hex', value: '#E30022' as HexColor };
    const result = paintPigmentMap(cadmiumRed);
    expect(result).toBe('#E30022');
  });
});

describe('mixWithWhitePigment', () => {
  it('returns valid hex at amount 0', () => {
    const result = mixWithWhitePigment(mid, 0);
    expect(result).toMatch(/^#[0-9a-f]{6}$/);
  });

  it('approaches white at amount 1', () => {
    const result = mixWithWhitePigment(mid, 1.0);
    // Should be very close to white
    expect(result).toMatch(/^#[e-f][0-9a-f][e-f][0-9a-f][e-f][0-9a-f]$/);
  });
});

describe('mixWithBlackPigment', () => {
  it('returns valid hex at amount 0', () => {
    const result = mixWithBlackPigment(mid, 0);
    expect(result).toMatch(/^#[0-9a-f]{6}$/);
  });

  it('approaches black at amount 1', () => {
    const result = mixWithBlackPigment(mid, 1.0);
    expect(result).toMatch(/^#0[0-3]0[0-3]0[0-3]$/);
  });
});
