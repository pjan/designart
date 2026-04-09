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

  // Quick check: if even max chroma is in gamut, return it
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

/**
 * Compute the gamut boundary curve for a given hue.
 * Returns an array of { L, maxC } objects from L=0 to L=1.
 */
export function gamutBoundary(H: number, steps: number = 100): Array<{ L: number; maxC: number }> {
  const result: Array<{ L: number; maxC: number }> = [];
  for (let i = 0; i <= steps; i++) {
    const L = i / steps;
    result.push({ L, maxC: maxChroma(L, H) });
  }
  return result;
}

// ============================================================================
// Chart-oriented gamut helpers
// ============================================================================

/**
 * For a given hue, find the lightness range where chromatic colors exist.
 *
 * Returns { lMin, lMax } — the L values where maxChroma first/last exceeds
 * the threshold. Returns { lMin: 0, lMax: 1 } if the hue is null (gray).
 *
 * @param hue - OKLCH hue angle, or null for gray
 * @param threshold - Minimum chroma to be considered "chromatic"
 * @param steps - Sampling resolution along L
 */
export function chromaticLightnessRange(
  hue: number | null | undefined,
  threshold: number = 0.02,
  steps: number = 100,
): { lMin: number; lMax: number } {
  if (hue === null || hue === undefined) return { lMin: 0, lMax: 1 };

  const boundary = gamutBoundary(hue, steps);
  const valid = boundary.filter((b) => b.maxC > threshold);
  if (valid.length < 2) return { lMin: 0, lMax: 1 };
  return { lMin: valid[0]!.L, lMax: valid[valid.length - 1]!.L };
}

/**
 * Compute the max chroma at N evenly-spaced lightness values for a given hue.
 * Used by the Chroma chart to draw the gamut boundary curve.
 *
 * @param hue - OKLCH hue angle
 * @param lStart - Starting lightness (typically the lightest level's L)
 * @param lEnd - Ending lightness (typically the darkest level's L)
 * @param steps - Number of sample points
 */
export function chromaBoundaryForRange(
  hue: number | null | undefined,
  lStart: number,
  lEnd: number,
  steps: number = 40,
): Array<{ L: number; maxC: number }> {
  if (hue === null || hue === undefined) {
    return Array.from({ length: steps + 1 }, (_, i) => ({
      L: lStart + (lEnd - lStart) * (i / steps),
      maxC: 0,
    }));
  }

  const result: Array<{ L: number; maxC: number }> = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const L = lStart + (lEnd - lStart) * t;
    result.push({ L, maxC: maxChroma(L, hue) });
  }
  return result;
}

/**
 * For an array of hue angles, compute the chromatic lightness range of each.
 * Used by the Level Detail lightness chart where X = different hues.
 *
 * @param hues - Array of OKLCH hue angles
 * @param threshold - Minimum chroma to be considered "chromatic"
 */
export function chromaticRangesForHues(
  hues: number[],
  threshold: number = 0.02,
): Array<{ hue: number; lMin: number; lMax: number }> {
  return hues.map((hue) => ({
    hue,
    ...chromaticLightnessRange(hue, threshold),
  }));
}

/**
 * For an array of (hue, L) pairs, compute the max chroma at each.
 * Used by the Level Detail chroma chart where each X position
 * is a different hue at a specific lightness.
 *
 * @param points - Array of { hue, L } objects
 */
export function maxChromaAtPoints(points: Array<{ hue: number; L: number }>): number[] {
  return points.map(({ hue, L }) => maxChroma(L, hue));
}
