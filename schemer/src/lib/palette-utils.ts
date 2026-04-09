/**
 * Pure utility functions for palette management.
 * Extracted from component logic so they can be tested independently.
 */

import { parseColorToHex } from '$color/convert.js';
import { hexToSrgb, srgbToOklch } from '$color/oklch.js';

/**
 * Parse a text string containing color definitions into deduplicated hue entries.
 * Accepts hex, rgb(), oklch(), named colors, etc. — anything parseColorToHex handles.
 * Filters out near-neutral colors (C < 0.01) and deduplicates hues within 15°.
 */
export function parseHuesFromText(input: string): Array<{ hex: string; H: number }> {
  const tokens = input
    .trim()
    .split(/[\s,;]+/)
    .filter(Boolean);
  const result: Array<{ hex: string; H: number }> = [];
  for (const token of tokens) {
    const hex = parseColorToHex(token);
    if (!hex) continue;
    const [, C, H] = srgbToOklch(hexToSrgb(hex));
    if (C < 0.01 || !isFinite(H)) continue;

    const isDupe = result.some((r) => {
      const diff = Math.abs(r.H - H) % 360;
      return Math.min(diff, 360 - diff) < 15;
    });
    if (!isDupe) result.push({ hex, H: Math.round(H) });
  }
  return result;
}

/**
 * Find the optimal hue angle for a new hue, maximizing minimum distance
 * from existing hues on the 360° wheel.
 */
export function allocateOptimalHue(existingHues: number[], step = 5): number {
  let best = 0;
  let bestD = 0;
  for (let a = 0; a < 360; a += step) {
    const d = existingHues.length
      ? Math.min(...existingHues.map((e) => Math.min(Math.abs(a - e), 360 - Math.abs(a - e))))
      : 360;
    if (d > bestD) {
      bestD = d;
      best = a;
    }
  }
  return best;
}
