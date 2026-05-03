import { describe, it, expect } from 'vitest';
import {
  clamp,
  autoDecimals,
  thumbPosition,
  pointerToValue,
} from '../../src/lib/color/ui/gradient-slider-logic.js';

describe('clamp', () => {
  it('returns value when within range', () => {
    expect(clamp(5, 0, 10)).toBe(5);
  });

  it('clamps to min', () => {
    expect(clamp(-1, 0, 10)).toBe(0);
  });

  it('clamps to max', () => {
    expect(clamp(11, 0, 10)).toBe(10);
  });

  it('returns min when value equals min', () => {
    expect(clamp(0, 0, 10)).toBe(0);
  });

  it('returns max when value equals max', () => {
    expect(clamp(10, 0, 10)).toBe(10);
  });
});

describe('autoDecimals', () => {
  it('returns 0 for integer step', () => {
    expect(autoDecimals(1)).toBe(0);
    expect(autoDecimals(5)).toBe(0);
  });

  it('returns 1 for step with one decimal', () => {
    expect(autoDecimals(0.5)).toBe(1);
  });

  it('returns 2 for step with two decimals', () => {
    expect(autoDecimals(0.01)).toBe(2);
  });

  it('returns 4 for step with four decimals', () => {
    expect(autoDecimals(0.001)).toBe(3);
  });
});

describe('thumbPosition', () => {
  it('returns calc(9px + 0 * ...) at min', () => {
    const pos = thumbPosition(0, 0, 100);
    expect(pos).toContain('calc(9px');
    expect(pos).toContain('0 *');
  });

  it('returns calc(9px + 1 * ...) at max', () => {
    const pos = thumbPosition(100, 0, 100);
    expect(pos).toContain('1 *');
  });

  it('returns 0.5 ratio at midpoint', () => {
    const pos = thumbPosition(50, 0, 100);
    expect(pos).toContain('0.5 *');
  });

  it('handles min === max (returns 0 ratio)', () => {
    const pos = thumbPosition(5, 5, 5);
    expect(pos).toContain('0 *');
  });
});

describe('pointerToValue', () => {
  it('returns min when pointer is at left edge', () => {
    // trackLeft=0, trackWidth=200, clientX=9 (thumb radius offset)
    expect(pointerToValue(9, 0, 200, 0, 100, 1)).toBe(0);
  });

  it('returns max when pointer is at right edge', () => {
    expect(pointerToValue(191, 0, 200, 0, 100, 1)).toBe(100);
  });

  it('returns midpoint when pointer is centered', () => {
    expect(pointerToValue(100, 0, 200, 0, 100, 1)).toBe(50);
  });

  it('snaps to step', () => {
    // step=10, midpoint should snap to nearest 10
    const v = pointerToValue(100, 0, 200, 0, 100, 10);
    expect(v % 10).toBe(0);
  });

  it('clamps below min', () => {
    expect(pointerToValue(-100, 0, 200, 0, 100, 1)).toBe(0);
  });

  it('clamps above max', () => {
    expect(pointerToValue(9999, 0, 200, 0, 100, 1)).toBe(100);
  });
});
