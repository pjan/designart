import { describe, it, expect } from 'vitest';
import {
  clamp,
  autoDecimals,
  thumbPosition,
  pointerToValue,
  fillPercent,
  trackFillStyle,
} from '../../src/lib/components/primitives/slider-logic.js';

describe('clamp', () => {
  it('returns value within range', () => expect(clamp(5, 0, 10)).toBe(5));
  it('clamps to min', () => expect(clamp(-1, 0, 10)).toBe(0));
  it('clamps to max', () => expect(clamp(11, 0, 10)).toBe(10));
});

describe('autoDecimals', () => {
  it('returns 0 for integer step', () => expect(autoDecimals(1)).toBe(0));
  it('returns 1 for step=0.5', () => expect(autoDecimals(0.5)).toBe(1));
  it('returns 2 for step=0.01', () => expect(autoDecimals(0.01)).toBe(2));
});

describe('thumbPosition', () => {
  it('is at left edge when value = min', () => {
    expect(thumbPosition(0, 0, 100)).toContain('0 *');
  });
  it('is at right edge when value = max', () => {
    expect(thumbPosition(100, 0, 100)).toContain('1 *');
  });
  it('is at midpoint', () => {
    expect(thumbPosition(50, 0, 100)).toContain('0.5 *');
  });
});

describe('pointerToValue', () => {
  it('returns min at left edge', () => {
    expect(pointerToValue(9, 0, 200, 0, 100, 1)).toBe(0);
  });
  it('returns max at right edge', () => {
    expect(pointerToValue(191, 0, 200, 0, 100, 1)).toBe(100);
  });
  it('snaps to step', () => {
    expect(pointerToValue(100, 0, 200, 0, 100, 10) % 10).toBe(0);
  });
});

describe('fillPercent', () => {
  it('returns 0 at min', () => expect(fillPercent(0, 0, 100)).toBe(0));
  it('returns 100 at max', () => expect(fillPercent(100, 0, 100)).toBe(100));
  it('returns 50 at midpoint', () => expect(fillPercent(50, 0, 100)).toBe(50));
  it('returns 0 when min equals max', () => expect(fillPercent(5, 5, 5)).toBe(0));
  it('works with negative min', () => expect(fillPercent(0, -100, 100)).toBe(50));
  it('clamps below 0', () => expect(fillPercent(-10, 0, 100)).toBe(0));
  it('clamps above 100', () => expect(fillPercent(110, 0, 100)).toBe(100));
});

describe('trackFillStyle', () => {
  it('returns the gradient prop directly when provided', () => {
    const g = 'linear-gradient(to right, red, blue)';
    expect(trackFillStyle(false, 50, 0, 100, 0, 100, g, 'horizontal')).toBe(g);
  });

  it('returns a linear-gradient for single horizontal mode', () => {
    const result = trackFillStyle(false, 50, 0, 100, 0, 100, '', 'horizontal');
    expect(result).toMatch(/^linear-gradient\(to right,/);
  });

  it('horizontal fill contains accent before 50% and border after for value=50', () => {
    const result = trackFillStyle(false, 50, 0, 100, 0, 100, '', 'horizontal');
    expect(result).toContain('var(--accent)');
    expect(result).toContain('50%');
  });

  it('returns a linear-gradient for single vertical mode', () => {
    const result = trackFillStyle(false, 50, 0, 100, 0, 100, '', 'vertical');
    expect(result).toMatch(/^linear-gradient\(to top,/);
  });

  it('returns a range gradient for range horizontal mode', () => {
    const result = trackFillStyle(true, 50, 20, 80, 0, 100, '', 'horizontal');
    expect(result).toMatch(/^linear-gradient\(to right,/);
    expect(result).toContain('20%');
    expect(result).toContain('80%');
  });

  it('returns a range gradient for range vertical mode', () => {
    const result = trackFillStyle(true, 50, 20, 80, 0, 100, '', 'vertical');
    expect(result).toMatch(/^linear-gradient\(to top,/);
  });

  it('at value=0, filled portion is empty (accent at 0%)', () => {
    const result = trackFillStyle(false, 0, 0, 100, 0, 100, '', 'horizontal');
    expect(result).toContain('0%');
  });

  it('at value=100, filled portion is full (accent at 100%)', () => {
    const result = trackFillStyle(false, 100, 0, 100, 0, 100, '', 'horizontal');
    expect(result).toContain('100%');
  });
});

describe('trackFillStyle — origin', () => {
  it('origin="start" matches the default behaviour', () => {
    const def = trackFillStyle(false, 50, 0, 100, 0, 100, '', 'horizontal');
    const explicit = trackFillStyle(false, 50, 0, 100, 0, 100, '', 'horizontal', 'start');
    expect(explicit).toBe(def);
  });

  it('origin="end" places empty before thumb and accent after', () => {
    const result = trackFillStyle(false, 25, 0, 100, 0, 100, '', 'horizontal', 'end');
    // Should be: border 0→25%, accent 25→100%
    expect(result).toMatch(/^linear-gradient\(to right,/);
    expect(result).toContain('var(--border)');
    expect(result).toContain('25%');
    expect(result).toContain('var(--accent)');
    // Accent must appear AFTER border in the string
    expect(result.indexOf('var(--accent)')).toBeGreaterThan(result.indexOf('var(--border)'));
  });

  it('origin="center" with value above midpoint fills from 50% to pct', () => {
    const result = trackFillStyle(false, 75, 0, 100, 0, 100, '', 'horizontal', 'center');
    expect(result).toContain('50%');
    expect(result).toContain('75%');
    // border at start, then accent from 50→75, then border again
    expect(result).toMatch(/var\(--border\).*50%.*var\(--accent\).*75%.*var\(--border\)/s);
  });

  it('origin="center" with value below midpoint fills from pct to 50%', () => {
    const result = trackFillStyle(false, 25, 0, 100, 0, 100, '', 'horizontal', 'center');
    expect(result).toContain('25%');
    expect(result).toContain('50%');
    expect(result).toMatch(/var\(--border\).*25%.*var\(--accent\).*50%.*var\(--border\)/s);
  });

  it('origin="center" with value exactly at midpoint returns no fill', () => {
    const result = trackFillStyle(false, 50, 0, 100, 0, 100, '', 'horizontal', 'center');
    expect(result).not.toContain('var(--accent)');
  });

  it('origin="center" works with negative range (value=0, min=-100, max=100)', () => {
    // 0 maps to 50% — no fill
    const result = trackFillStyle(false, 0, 0, 0, -100, 100, '', 'horizontal', 'center');
    // fillPercent(0, -100, 100) = 50
    expect(result).not.toContain('var(--accent)');
  });

  it('origin is ignored for range mode', () => {
    const withOrigin = trackFillStyle(true, 50, 20, 80, 0, 100, '', 'horizontal', 'center');
    const without = trackFillStyle(true, 50, 20, 80, 0, 100, '', 'horizontal');
    expect(withOrigin).toBe(without);
  });

  it('origin="end" vertical uses "to top" direction', () => {
    const result = trackFillStyle(false, 25, 0, 100, 0, 100, '', 'vertical', 'end');
    expect(result).toMatch(/^linear-gradient\(to top,/);
  });
});
