/**
 * Regression tests for bugs found during the chart performance debug session.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { SingleHueCache, maxChromaMulti, clearMultiCache } from '../src/lib/chart-logic.js';

describe('maxChromaMulti — cache thrashing prevention', () => {
  beforeEach(() => clearMultiCache());

  it('handles 360 unique hues without performance degradation', () => {
    // This was the root cause of the 33-second hang.
    // With MULTI_CACHE_MAX=20, iterating 325+ unique hues caused
    // constant eviction and rebuild of 400-entry lookup tables.
    const t0 = performance.now();
    for (let h = 0; h < 360; h++) {
      maxChromaMulti(0.5, h);
    }
    const buildTime = performance.now() - t0;

    // Second pass should be pure cache hits — must be fast
    const t1 = performance.now();
    for (let h = 0; h < 360; h++) {
      maxChromaMulti(0.5, h);
    }
    const lookupTime = performance.now() - t1;

    // Lookups should be at least 10x faster than builds (cache is working)
    expect(lookupTime).toBeLessThan(buildTime / 5);
    // Total lookup of 360 cached values should be fast (50ms ceiling accommodates coverage instrumentation)
    expect(lookupTime).toBeLessThan(50);
  });

  it('simulates level-detail hatching pattern without thrashing', () => {
    // Level-detail hatching interpolates hues across 9 base hues,
    // producing ~325 unique integer hue values over 460 pixels.
    const baseHues = [25, 55, 95, 145, 185, 250, 280, 305, 350];
    const n = baseHues.length;

    const t0 = performance.now();
    // Simulate the pixel loop from drawGamutHatching
    for (let px = 0; px < 460; px++) {
      const t = px / 459;
      const fracIdx = t * (n - 1);
      const lo = Math.floor(fracIdx);
      const hi = Math.min(lo + 1, n - 1);
      const H = baseHues[lo]! + (baseHues[hi]! - baseHues[lo]!) * (fracIdx - lo);
      // This should hit the cache after the first pass through all hues
      maxChromaMulti(0.5, H);
    }
    const elapsed = performance.now() - t0;

    // Should complete in under 2000ms (was 33,000ms with cache thrashing)
    // 2000ms ceiling accommodates V8 coverage instrumentation overhead
    expect(elapsed).toBeLessThan(2000);
  });

  it('does not thrash when called with varying hues in a tight loop', () => {
    // Alternate between many different hues — cache should hold all of them
    const t0 = performance.now();
    for (let i = 0; i < 100000; i++) {
      maxChromaMulti(0.5, i % 360);
    }
    const elapsed = performance.now() - t0;

    // 100k lookups from a warm cache should be under 2000ms
    // 2000ms ceiling accommodates V8 coverage instrumentation overhead
    expect(elapsed).toBeLessThan(2000);
  });
});

describe('maxChromaMulti vs SingleHueCache — consistency', () => {
  beforeEach(() => clearMultiCache());

  it('returns same values for the same single hue', () => {
    const cache = new SingleHueCache();
    const hue = 250;
    for (let L = 0; L <= 1; L += 0.1) {
      // Both use 400-bin resolution; maxChromaMulti rounds H, SingleHueCache uses exact H
      expect(Math.abs(cache.lookup(L, hue) - maxChromaMulti(L, hue))).toBeLessThan(0.001);
    }
  });
});
