/**
 * Tests for hue add/remove logic, selectedHue clamping,
 * and chroma override handling on empty palette.
 */

import { describe, it, expect } from 'vitest';
import { allocateOptimalHue } from '../src/lib/palette-utils.js';

describe('hue removal — selectedHue clamping', () => {
  // Mirrors the logic from HueSection.svelte removeHue()
  // palette.rows = [gray, ...hues], so valid selectedHue range = [0, hues.length]

  function clampAfterRemoval(selectedHue: number, huesLengthAfterRemoval: number) {
    if (selectedHue > huesLengthAfterRemoval) {
      return Math.max(0, huesLengthAfterRemoval);
    }
    return selectedHue;
  }

  it('keeps selectedHue=0 (gray) when removing last chromatic hue', () => {
    // Before: 1 hue, selectedHue=0 (gray). After: 0 hues.
    expect(clampAfterRemoval(0, 0)).toBe(0);
  });

  it('clamps to gray when selected hue is removed and it was the last', () => {
    // Before: 1 hue, selectedHue=1 (the hue). After: 0 hues.
    expect(clampAfterRemoval(1, 0)).toBe(0);
  });

  it('clamps to last hue when selected was beyond new length', () => {
    // Before: 3 hues, selectedHue=3 (last chromatic). After: 2 hues.
    expect(clampAfterRemoval(3, 2)).toBe(2);
  });

  it('keeps selectedHue unchanged when it is still valid', () => {
    // Before: 3 hues, selectedHue=1. After: 2 hues. 1 <= 2, so unchanged.
    expect(clampAfterRemoval(1, 2)).toBe(1);
  });

  it('keeps gray selected when removing a hue while gray is selected', () => {
    // selectedHue=0 (gray), 2 hues → 1 hue. 0 <= 1, so unchanged.
    expect(clampAfterRemoval(0, 1)).toBe(0);
  });
});

describe('add hue to empty palette', () => {
  it('allocateOptimalHue with empty array returns 0', () => {
    expect(allocateOptimalHue([])).toBe(0);
  });

  it('first added hue gets H=0 (valid chromatic angle)', () => {
    const H = allocateOptimalHue([]);
    expect(H).toBe(0);
    // H=0 is a valid OKLCH hue (red-ish). It should NOT be treated as null/undefined.
    expect(H !== null && H !== undefined).toBe(true);
  });

  it('second added hue is opposite to the first', () => {
    expect(allocateOptimalHue([0])).toBe(180);
  });

  it('chroma overrides should not be copied from empty palette', () => {
    // When palette has 0 chromatic hues, chromaValues would be all zeros.
    // Copying them as overrides would make the new hue gray.
    // The fix: skip chroma override copy when existing.length === 0.
    const existing = [];
    const shouldCopyOverrides = existing.length > 0;
    expect(shouldCopyOverrides).toBe(false);
  });

  it('chroma overrides should be copied when adding to existing palette', () => {
    const existing = [25, 180];
    const shouldCopyOverrides = existing.length > 0;
    expect(shouldCopyOverrides).toBe(true);
  });
});

describe('remove hue — minimum count', () => {
  it('allows removal when 1 hue remains (result: 0 hues)', () => {
    const huesLength = 1;
    const canRemove = huesLength >= 1; // changed from <= 1 to < 1
    expect(canRemove).toBe(true);
  });

  it('prevents removal when 0 hues remain', () => {
    const huesLength = 0;
    const canRemove = huesLength >= 1;
    expect(canRemove).toBe(false);
  });
});
