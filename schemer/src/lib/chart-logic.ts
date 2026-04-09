/**
 * Pure logic for chart components.
 * Includes maxChroma memoization and hit detection for drag interaction.
 */

import { maxChroma } from '$color/gamut.js';
import { xsc, CHART_W } from '$ui/chart-render.js';
import type { ScaleLinear } from 'd3-scale';

// ── maxChroma memoization ────────────────────────────────────────────────────
// The gamut hatching calls maxChroma(L, H) for every pixel in the plot area.
// For a given H, we cache results at discrete L values (resolution = 400 bins)
// to avoid redundant 20-iteration binary searches.
//
// SingleHueCache is a class rather than a module-level singleton so that
// tests can instantiate their own isolated instances with no shared state,
// making them deterministic without needing an invalidation call between runs.

const CACHE_RESOLUTION = 400;

/**
 * One-slot lookup table keyed by hue angle. On the first call for a new hue
 * it builds a 401-entry Float64Array covering L∈[0,1] in 400 equal bins;
 * subsequent calls with the same H return the stored value in O(1).
 */
export class SingleHueCache {
  #hue: number | null = null;
  #table: Float64Array | null = null;

  lookup(L: number, H: number): number {
    if (H !== this.#hue) {
      this.#hue = H;
      this.#table = new Float64Array(CACHE_RESOLUTION + 1);
      for (let i = 0; i <= CACHE_RESOLUTION; i++) {
        this.#table[i] = maxChroma(i / CACHE_RESOLUTION, H);
      }
    }
    const idx = Math.round(L * CACHE_RESOLUTION);
    return this.#table![Math.max(0, Math.min(CACHE_RESOLUTION, idx))]!;
  }
}

// ── Multi-hue cache for level-detail charts ──────────────────────────────────
// Level-detail charts interpolate between multiple hues, so the single-hue
// cache doesn't help. Use a Map keyed by rounded hue with LRU eviction.
//
// LRU via JS Map insertion order: the Map head is always the least-recently
// used entry. On a hit we delete + re-set, moving the entry to the tail
// (most recently used). On a miss we evict the head before inserting.
// Without the delete+set on hit this degrades to FIFO, which can evict a
// small "hot" working set (e.g. 5 palette hues) that happens to have been
// inserted earlier than a flood of interpolated intermediate hues.

const _multiCache = new Map<number, Float64Array>();
export const MULTI_CACHE_MAX = 400; // > 360 possible integer hue keys → no eviction in normal use

export function maxChromaMulti(L: number, H: number): number {
  const hueKey = Math.round(H);
  let table = _multiCache.get(hueKey);
  if (!table) {
    table = new Float64Array(CACHE_RESOLUTION + 1);
    for (let i = 0; i <= CACHE_RESOLUTION; i++) {
      table[i] = maxChroma(i / CACHE_RESOLUTION, hueKey);
    }
    if (_multiCache.size >= MULTI_CACHE_MAX) {
      // Evict least-recently-used (= Map head).
      _multiCache.delete(_multiCache.keys().next().value!);
    }
    _multiCache.set(hueKey, table);
  } else {
    // Promote to most-recently-used: delete then re-insert moves the entry
    // to the Map tail without changing the stored Float64Array reference.
    _multiCache.delete(hueKey);
    _multiCache.set(hueKey, table);
  }
  const idx = Math.round(L * CACHE_RESOLUTION);
  return table[Math.max(0, Math.min(CACHE_RESOLUTION, idx))]!;
}

export function clearMultiCache(): void {
  _multiCache.clear();
}

/** Exposed for tests only — checks whether a hue key is present in the LRU cache. */
export function _multiCacheHas(H: number): boolean {
  return _multiCache.has(Math.round(H));
}

// ── Hit detection ────────────────────────────────────────────────────────────

const HIT_RADIUS = 8;

/**
 * Find which data point (if any) the pointer is near.
 *
 * @param offsetX - Pointer offset X on canvas element
 * @param offsetY - Pointer offset Y on canvas element
 * @param canvasDisplayWidth - Canvas CSS width (offsetWidth)
 * @param n - Number of data points
 * @param values - Y-axis data values
 * @param yScale - d3 scale for Y axis
 * @returns Index of nearest point, or -1 if none within HIT_RADIUS
 */
export function hitTest(
  offsetX: number,
  offsetY: number,
  canvasDisplayWidth: number,
  n: number,
  values: number[],
  yScale: ScaleLinear<number, number>,
): number {
  const scale = canvasDisplayWidth / CHART_W;
  const chartX = offsetX / scale;
  const chartY = offsetY / scale;
  const x = xsc(n);
  let best = -1;
  let bestDist = HIT_RADIUS;
  for (let i = 0; i < n; i++) {
    const d = Math.hypot(chartX - x(i)!, chartY - yScale(values[i]!)!);
    if (d < bestDist) {
      bestDist = d;
      best = i;
    }
  }
  return best;
}

/**
 * Convert a pointer Y position to a data value via the Y scale.
 *
 * @param offsetY - Pointer offset Y on canvas
 * @param canvasDisplayWidth - Canvas CSS width
 * @param yScale - d3 scale with .invert()
 * @returns Raw (unclamped) data value
 */
export function pointerToDataValue(
  offsetY: number,
  canvasDisplayWidth: number,
  yScale: ScaleLinear<number, number>,
): number {
  const scale = canvasDisplayWidth / CHART_W;
  return yScale.invert(offsetY / scale);
}
