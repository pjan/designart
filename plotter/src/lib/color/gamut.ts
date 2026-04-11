// sRGB gamut boundary detection for OKLCH colors

import { oklchToSrgb } from './oklch.js';

const EPSILON = 0.001;

/**
 * Check if an OKLCH color is representable in sRGB.
 */
export function isInSrgbGamut(lch: [number, number, number]): boolean {
  const rgb = oklchToSrgb(lch);
  return rgb.every((c) => c >= -EPSILON && c <= 1 + EPSILON);
}

/**
 * Find the maximum chroma for a given (L, H) that stays within sRGB gamut.
 * Uses binary search, converging in ~12 iterations.
 */
export function maxChroma(L: number, H: number, epsilon: number = EPSILON): number {
  if (L <= 0 || L >= 1) return 0;

  let low = 0;
  let high = 0.4; // OKLCH chroma rarely exceeds 0.37 in sRGB

  if (isInSrgbGamut([L, high, H])) return high;

  for (let i = 0; i < 20; i++) {
    const mid = (low + high) / 2;
    if (isInSrgbGamut([L, mid, H])) {
      low = mid;
    } else {
      high = mid;
    }
    if (high - low < epsilon) break;
  }

  return low;
}
