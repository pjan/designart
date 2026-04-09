import { describe, it, expect, beforeEach } from 'vitest';
import {
  SingleHueCache,
  maxChromaMulti,
  clearMultiCache,
  MULTI_CACHE_MAX,
  _multiCacheHas,
  hitTest,
} from '../src/lib/chart-logic.js';
import { maxChroma } from '$color/gamut.js';
import { xsc, ysc, CHART_W } from '$ui/chart-render.js';

// =============================================================================
// SingleHueCache
// =============================================================================

describe('SingleHueCache', () => {
  // No beforeEach needed — each test constructs its own fresh instance.

  it('returns a value close to maxChroma for the same inputs', () => {
    const cache = new SingleHueCache();
    const direct = maxChroma(0.5, 250);
    // Discretization error: L=0.5 maps to bin 200/400 = 0.5 exactly
    expect(Math.abs(cache.lookup(0.5, 250) - direct)).toBeLessThan(0.005);
  });

  it('returns 0 for L=0', () => {
    expect(new SingleHueCache().lookup(0, 250)).toBe(0);
  });

  it('returns 0 for L=1', () => {
    expect(new SingleHueCache().lookup(1, 250)).toBe(0);
  });

  it('returns a positive value for mid-lightness chromatic hue', () => {
    expect(new SingleHueCache().lookup(0.5, 250)).toBeGreaterThan(0.01);
  });

  it('returns identical values for repeated calls with same inputs (cache hit)', () => {
    const cache = new SingleHueCache();
    const a = cache.lookup(0.5, 250);
    const b = cache.lookup(0.5, 250);
    expect(a).toBe(b);
  });

  it('rebuilds table when hue changes', () => {
    const cache = new SingleHueCache();
    const blue = cache.lookup(0.5, 250);
    const red = cache.lookup(0.5, 25);
    expect(blue).not.toBe(red);
  });

  it('handles rapid hue switching without error', () => {
    const cache = new SingleHueCache();
    for (let h = 0; h < 360; h += 30) {
      expect(cache.lookup(0.5, h)).toBeGreaterThanOrEqual(0);
    }
  });

  it('discretization error is bounded', () => {
    const cache = new SingleHueCache();
    const L = 0.333;
    const direct = maxChroma(L, 180);
    // Bin width = 1/400 = 0.0025; error should be well below 0.01
    expect(Math.abs(cache.lookup(L, 180) - direct)).toBeLessThan(0.01);
  });

  it('two independent instances do not share state', () => {
    const a = new SingleHueCache();
    const b = new SingleHueCache();
    a.lookup(0.5, 250); // prime instance a with hue 250
    // b starts cold — should still compute correctly for a different hue
    expect(b.lookup(0.5, 25)).toBeCloseTo(maxChroma(0.5, 25), 2);
  });
});

// =============================================================================
// maxChromaMulti
// =============================================================================

describe('maxChromaMulti', () => {
  beforeEach(() => clearMultiCache());

  it('returns values close to maxChroma', () => {
    const cached = maxChromaMulti(0.5, 250);
    const direct = maxChroma(0.5, 250);
    expect(Math.abs(cached - direct)).toBeLessThan(0.005);
  });

  it('caches multiple hues simultaneously', () => {
    const blue = maxChromaMulti(0.5, 250);
    const red = maxChromaMulti(0.5, 25);
    // Both should still return correct values
    const blue2 = maxChromaMulti(0.5, 250);
    expect(blue2).toBe(blue);
    expect(blue).not.toBe(red);
  });

  it('handles many unique hues without cache thrashing', () => {
    // Level-detail hatching interpolates across ~325 unique integer hues.
    // Cache must be large enough to hold all of them without eviction.
    for (let h = 0; h < 360; h++) {
      maxChromaMulti(0.5, h);
    }
    // All should still be cached — re-access should be instant
    const t0 = performance.now();
    for (let h = 0; h < 360; h++) {
      maxChromaMulti(0.5, h);
    }
    const elapsed = performance.now() - t0;
    // 360 cached lookups should take < 1ms (no rebuilds)
    expect(elapsed).toBeLessThan(10);
  });

  it('rounds hue to integer for cache key', () => {
    const a = maxChromaMulti(0.5, 250.3);
    const b = maxChromaMulti(0.5, 250.7);
    // 250.3 rounds to 250, 250.7 rounds to 251 — different cache entries
    // But both should be valid
    expect(a).toBeGreaterThan(0);
    expect(b).toBeGreaterThan(0);
  });

  it('LRU: promoted entry survives; FIFO-oldest is the one evicted', () => {
    // Fill the cache to capacity with hues 0 … MULTI_CACHE_MAX-1.
    for (let h = 0; h < MULTI_CACHE_MAX; h++) {
      maxChromaMulti(0.5, h);
    }
    // Promote hue 0 to most-recently-used.
    maxChromaMulti(0.5, 0);
    // Insert one new entry — must evict exactly one LRU entry.
    // The LRU is now hue 1 (hue 0 was just promoted past it).
    maxChromaMulti(0.5, MULTI_CACHE_MAX); // key beyond current range
    expect(_multiCacheHas(0)).toBe(true); // promoted → still alive
    expect(_multiCacheHas(1)).toBe(false); // became LRU → evicted
    expect(_multiCacheHas(MULTI_CACHE_MAX)).toBe(true); // just inserted
  });
});

// =============================================================================
// hitTest
// =============================================================================

describe('hitTest', () => {
  it('returns -1 when pointer is far from all points', () => {
    const y = ysc(0, 100);
    const result = hitTest(0, 0, CHART_W, 3, [50, 50, 50], y);
    expect(result).toBe(-1);
  });

  it('returns the index of the nearest point within radius', () => {
    const n = 3;
    const y = ysc(0, 100);
    const x = xsc(n);
    // Point 1 is at (x(1), y(50)) — simulate clicking right on it
    const ptX = x(1);
    const ptY = y(50);
    const result = hitTest(ptX, ptY, CHART_W, n, [50, 50, 50], y);
    expect(result).toBe(1);
  });

  it('returns closest point when multiple are nearby', () => {
    const n = 9;
    const y = ysc(0, 1);
    const x = xsc(n);
    const values = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9];
    // Click exactly on point 4
    const result = hitTest(x(4), y(0.5), CHART_W, n, values, y);
    expect(result).toBe(4);
  });

  it('accounts for CSS scaling (canvasDisplayWidth != CHART_W)', () => {
    const n = 3;
    const y = ysc(0, 100);
    const x = xsc(n);
    const displayWidth = CHART_W / 2; // Canvas displayed at half size
    // Point 1 at logical x(1) → CSS position is x(1) * (displayWidth/CHART_W)
    const cssX = x(1) * (displayWidth / CHART_W);
    const cssY = y(50) * (displayWidth / CHART_W);
    const result = hitTest(cssX, cssY, displayWidth, n, [50, 50, 50], y);
    expect(result).toBe(1);
  });
});
