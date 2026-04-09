import { describe, it, expect } from 'vitest';
import {
  clamp,
  autoDecimals,
  thumbPosition,
  pointerToValue,
} from '../src/lib/gradient-slider-logic.js';

describe('clamp', () => {
  it('returns value when within range', () => {
    expect(clamp(5, 0, 10)).toBe(5);
  });

  it('returns min when value is below', () => {
    expect(clamp(-1, 0, 10)).toBe(0);
  });

  it('returns max when value is above', () => {
    expect(clamp(15, 0, 10)).toBe(10);
  });

  it('returns min when min equals max', () => {
    expect(clamp(5, 3, 3)).toBe(3);
  });

  it('handles negative ranges', () => {
    expect(clamp(-5, -10, -1)).toBe(-5);
    expect(clamp(0, -10, -1)).toBe(-1);
    expect(clamp(-20, -10, -1)).toBe(-10);
  });

  it('returns exact boundary values', () => {
    expect(clamp(0, 0, 10)).toBe(0);
    expect(clamp(10, 0, 10)).toBe(10);
  });
});

describe('autoDecimals', () => {
  it('returns 0 for integer step', () => {
    expect(autoDecimals(1)).toBe(0);
    expect(autoDecimals(5)).toBe(0);
  });

  it('returns 1 for step with 1 decimal', () => {
    expect(autoDecimals(0.5)).toBe(1);
    expect(autoDecimals(0.1)).toBe(1);
  });

  it('returns 2 for step with 2 decimals', () => {
    expect(autoDecimals(0.01)).toBe(2);
    expect(autoDecimals(0.25)).toBe(2);
  });

  it('returns 3 for step with 3 decimals', () => {
    expect(autoDecimals(0.001)).toBe(3);
  });

  it('returns 4 for step with 4 decimals', () => {
    expect(autoDecimals(0.0001)).toBe(4);
  });
});

describe('thumbPosition', () => {
  it('returns leftmost position when value equals min', () => {
    expect(thumbPosition(0, 0, 100)).toBe('calc(9px + 0 * (100% - 18px))');
  });

  it('returns rightmost position when value equals max', () => {
    expect(thumbPosition(100, 0, 100)).toBe('calc(9px + 1 * (100% - 18px))');
  });

  it('returns midpoint for value halfway', () => {
    expect(thumbPosition(50, 0, 100)).toBe('calc(9px + 0.5 * (100% - 18px))');
  });

  it('handles min equals max without division by zero', () => {
    expect(thumbPosition(5, 5, 5)).toBe('calc(9px + 0 * (100% - 18px))');
  });

  it('handles non-zero min', () => {
    // value=15, min=10, max=20 → ratio = 0.5
    expect(thumbPosition(15, 10, 20)).toBe('calc(9px + 0.5 * (100% - 18px))');
  });
});

describe('pointerToValue', () => {
  // Simulate a track at x=100, width=200
  const LEFT = 100;
  const WIDTH = 200;

  it('returns min when pointer is at left edge', () => {
    // pointer at trackLeft + thumbRadius = 100 + 9 = 109
    expect(pointerToValue(109, LEFT, WIDTH, 0, 100, 1)).toBe(0);
  });

  it('returns max when pointer is at right edge', () => {
    // pointer at trackLeft + width - thumbRadius = 100 + 200 - 9 = 291
    expect(pointerToValue(291, LEFT, WIDTH, 0, 100, 1)).toBe(100);
  });

  it('returns midpoint when pointer is centered', () => {
    // pointer at trackLeft + width/2 = 200
    expect(pointerToValue(200, LEFT, WIDTH, 0, 100, 1)).toBe(50);
  });

  it('clamps to min when pointer is left of track', () => {
    expect(pointerToValue(50, LEFT, WIDTH, 0, 100, 1)).toBe(0);
  });

  it('clamps to max when pointer is right of track', () => {
    expect(pointerToValue(400, LEFT, WIDTH, 0, 100, 1)).toBe(100);
  });

  it('snaps to step increments', () => {
    // With step=10, value should snap to nearest 10
    const val = pointerToValue(200, LEFT, WIDTH, 0, 100, 10);
    expect(val % 10).toBe(0);
    expect(val).toBe(50);
  });

  it('works with non-zero min', () => {
    const val = pointerToValue(200, LEFT, WIDTH, 50, 150, 1);
    expect(val).toBe(100); // midpoint of [50, 150]
  });

  it('works with fractional step', () => {
    const val = pointerToValue(200, LEFT, WIDTH, 0, 1, 0.01);
    expect(val).toBeCloseTo(0.5, 2);
  });

  it('handles zero-width track without crashing', () => {
    const val = pointerToValue(100, 100, 0, 0, 100, 1);
    expect(val).toBe(0); // should clamp to min
  });
});
