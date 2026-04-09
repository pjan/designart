// Symmetric APCA-based palette generation.
//
// The palette has 9 levels (100–900) between two user-defined backgrounds
// (level 0 = light, level 1000 = dark).
//
// Level 500 is the perceptual midpoint: equal APCA contrast to both backgrounds.
// Levels 100–400 are light colors, spaced by contrast against the light bg.
// Levels 600–900 mirror 400–100 by contrast against the dark bg.
// All hues at the same level share the same chroma (capped to the minimum
// maxChroma across all hues at that level).

import {
  oklchToSrgb,
  srgbToHex,
  srgbToOklch,
  oklchToOklab,
  oklabToOklch,
  srgbToLinearRgb,
  linearRgbToOklab,
} from '../color/oklch.js';
import { maxChroma } from '../color/gamut.js';
import { screenLuminance, apcaContrastFromY, apcaSoftClamp } from '../color/apca.js';
import { binarySearch } from '../utils/binarySearch.js';
import type {
  Stop,
  GeneratedCell,
  BgInfo,
  GeneratedRow,
  GeneratedPalette,
  SpacingMode,
  ChromaMode,
  GrayMode,
  PaletteMode,
  ColorOverrides,
} from '../types.js';

// ============================================================================
// Internal helpers
// ============================================================================

function apcaY(srgb: [number, number, number]): number {
  return apcaSoftClamp(screenLuminance(srgb));
}

/**
 * Find Y such that |Lc(Y on bgY)| = targetAbsLc.
 * @param isLighter - true if Y should be lighter than bgY
 */
function findYForAbsLc(bgY: number, targetAbsLc: number, isLighter: boolean): number {
  const lo = isLighter ? bgY : 0;
  const hi = isLighter ? 1 : bgY;
  // For lighter colors: Lc increases as Y increases → flip=false.
  // For darker colors: Lc increases as Y decreases → flip=true.
  return binarySearch(
    (mid) => Math.abs(apcaContrastFromY(apcaSoftClamp(mid), bgY)),
    lo,
    hi,
    targetAbsLc,
    64,
    isLighter ? false : true,
  );
}

/**
 * Find OKLCH L such that (L, C, H) produces a target APCA screen luminance.
 *
 * Binary-search convergence:
 * - Domain: L ∈ [0, 1] (OKLCH lightness)
 * - Monotonicity: apcaY(L, C, H) is strictly increasing in L for any fixed (C, H)
 *   because raising lightness always raises screen luminance after sRGB clamping.
 * - Epsilon: 30 iterations → bracket width ≤ 1 / 2^30 ≈ 9 × 10^−10 (sub-rounding
 *   error in practice; actual hex output resolves differences ≥ 1/255 ≈ 0.004).
 * - Why 30 suffices: we only need L accurate enough that the resulting hex differs
 *   by ≤ 1 sRGB step; 2^30 ≫ 255, so 30 bisections are more than sufficient.
 */
export function findLForTargetAPCAY(targetY: number, H: number, C: number): number {
  return binarySearch(
    (L) =>
      apcaY(
        oklchToSrgb([L, C, H]).map((v) => Math.max(0, Math.min(1, v))) as [number, number, number],
      ),
    0,
    1,
    targetY,
    30,
  );
}

/**
 * Find OKLCH L such that (L, maxChroma(L, H), H) produces target APCA Y.
 * Used in max chroma mode where each color gets its own maximum chroma.
 */
function findLForTargetAPCAYMaxChroma(targetY: number, H: number): number {
  return binarySearch(
    (L) => {
      const C = maxChroma(L, H);
      return apcaY(
        oklchToSrgb([L, C, H]).map((v) => Math.max(0, Math.min(1, v))) as [number, number, number],
      );
    },
    0,
    1,
    targetY,
    30,
  );
}

// ============================================================================
// Symmetric midpoint
// ============================================================================

/**
 * Find the APCA screen luminance Y where |Lc(Y on lightBg)| = |Lc(Y on darkBg)|.
 * This is the perceptual midpoint — level 500.
 *
 * Binary-search convergence:
 * - Domain: Y ∈ [bgDarkY, bgLightY]
 * - Monotonicity: as Y increases from bgDarkY toward bgLightY, Lc on the light
 *   background *decreases* (colour gets closer to the light bg) while Lc on the
 *   dark background *increases* (colour moves further from the dark bg). Therefore
 *   lcOnLight − lcOnDark is strictly decreasing in Y, crossing zero exactly once.
 * - Epsilon: 64 iterations → bracket width ≤ (bgLightY − bgDarkY) / 2^64 ≈ 5 × 10^−20,
 *   negligible relative to any perceptible luminance difference.
 * - flip=true: when fn(mid) > 0 (lcOnLight still greater), we need a higher Y, so we
 *   raise lo — opposite of the default convention.
 */
export function findSymmetricMidpoint(bgLightY: number, bgDarkY: number): number {
  // Narrows toward mid where lcOnLight <= lcOnDark (i.e. difference <= 0).
  // flip=true means: if fn(mid) > 0 (lcOnLight > lcOnDark), move lo up.
  return binarySearch(
    (mid) => {
      const lcOnLight = Math.abs(apcaContrastFromY(apcaSoftClamp(mid), bgLightY));
      const lcOnDark = Math.abs(apcaContrastFromY(apcaSoftClamp(mid), bgDarkY));
      return lcOnLight - lcOnDark;
    },
    bgDarkY,
    bgLightY,
    0,
    64,
    true,
  );
}

// ============================================================================
// APCA stop computation
// ============================================================================

interface StopResult {
  stops: Stop[];
  bgLight: BgInfo;
  bgDark: BgInfo;
  midpointLc: number;
  spacingMode: SpacingMode;
}

/**
 * Compute symmetric APCA stops for the 9 palette levels (100–900).
 *
 * The algorithm places level 500 at the perceptual midpoint — the luminance Y
 * where |Lc(Y on lightBg)| = |Lc(Y on darkBg)|. Levels 100–400 are then spaced
 * between the light background and level 500:
 * - `'linear'` mode: uniform step size in Lc terms (iterates to find the step
 *   that arrives at the midpoint after 5 increments).
 * - `'anchored'` mode: each step is midpointLc / 5, anchored at the light bg.
 * Levels 600–900 mirror 400–100 by matching Lc on the dark background.
 *
 * Each stop stores the target APCA screen luminance Y and the corresponding
 * achromatic OKLCH lightness L (used as a starting point for hue rows).
 *
 * @param bgLightSrgb - Level 0 background colour as sRGB [0, 1]
 * @param bgDarkSrgb - Level 1000 background colour as sRGB [0, 1]
 * @param spacingMode - How to distribute intermediate levels; defaults to `'linear'`
 * @returns Stop array (100–900), background BgInfo objects, midpoint Lc value,
 *   and the spacing mode used
 */
export function computeAPCAStops(
  bgLightSrgb: [number, number, number],
  bgDarkSrgb: [number, number, number],
  spacingMode: SpacingMode = 'linear',
): StopResult {
  const bgLightY = apcaY(bgLightSrgb);
  const bgDarkY = apcaY(bgDarkSrgb);

  const Y500 = findSymmetricMidpoint(bgLightY, bgDarkY);
  const midpointLc = Math.abs(apcaContrastFromY(apcaSoftClamp(Y500), bgDarkY));
  const midpointLcOnLight = Math.abs(apcaContrastFromY(apcaSoftClamp(Y500), bgLightY));

  // Light half: levels 100–400 (between light bg and midpoint)
  let lightHalfY: number[];

  if (spacingMode === 'anchored') {
    const stepLcLight = midpointLcOnLight / 5;
    lightHalfY = [];
    for (let i = 1; i <= 4; i++) {
      lightHalfY.push(findYForAbsLc(bgLightY, stepLcLight * i, false));
    }
  } else {
    let loStep = 0,
      hiStep = 30;
    for (let iter = 0; iter < 64; iter++) {
      const midStep = (loStep + hiStep) / 2;
      const levels = [bgLightY];
      let cur = bgLightY;
      for (let s = 0; s < 5; s++) {
        const nextY = findYForAbsLc(cur, midStep, false);
        levels.push(apcaSoftClamp(nextY));
        cur = apcaSoftClamp(nextY);
      }
      if (levels[5]! > Y500) loStep = midStep;
      else hiStep = midStep;
    }
    const step = (loStep + hiStep) / 2;
    lightHalfY = [];
    let cur = bgLightY;
    for (let s = 0; s < 4; s++) {
      const nextY = findYForAbsLc(cur, step, false);
      lightHalfY.push(apcaSoftClamp(nextY));
      cur = apcaSoftClamp(nextY);
    }
  }

  // Dark half: levels 600–900 mirror 400–100
  const darkHalfY: number[] = [];
  for (let i = 0; i < 4; i++) {
    const mirrorIdx = 3 - i;
    const mirrorLcOnLight = Math.abs(
      apcaContrastFromY(apcaSoftClamp(lightHalfY[mirrorIdx]!), bgLightY),
    );
    darkHalfY.push(findYForAbsLc(bgDarkY, mirrorLcOnLight, true));
  }

  // Build stops: 100, 200, ..., 900
  const allY = [...lightHalfY, Y500, ...darkHalfY];
  const stops: Stop[] = [];
  for (let i = 0; i < 9; i++) {
    const label = (i + 1) * 100;
    const Y = allY[i]!;
    const srgbGray = Math.pow(Math.max(0, Y), 1 / 2.4);
    const L = srgbToOklch([srgbGray, srgbGray, srgbGray])[0]!;
    stops.push({ index: i, label, apcaY: Y, L });
  }

  return {
    stops,
    bgLight: { srgb: bgLightSrgb, apcaY: bgLightY },
    bgDark: { srgb: bgDarkSrgb, apcaY: bgDarkY },
    midpointLc,
    spacingMode,
  };
}

// ============================================================================
// Stop matching
// ============================================================================

/**
 * Find the index (0–8) of the stop whose apcaY is closest to the given value.
 * Used to match a key color to its nearest palette level.
 */
export function findClosestStopIndex(stops: Stop[], targetY: number): number {
  let minDist = Infinity,
    closest = 0;
  for (let i = 0; i < stops.length; i++) {
    const dist = Math.abs(stops[i]!.apcaY - targetY);
    if (dist < minDist) {
      minDist = dist;
      closest = i;
    }
  }
  return closest;
}

// ============================================================================
// Chroma capping
// ============================================================================

/**
 * Compute the chroma cap for each level: the minimum maxChroma across all hues.
 *
 * **Why refinement is needed:** The naïve approach takes `cap = min(maxChroma(stop.L, H))`
 * at the achromatic L for the stop. But `findLForTargetAPCAY` solves for a *different* L
 * that keeps the actual APCA contrast once chroma C is applied. That solved L may sit at a
 * narrower point in gamut space, so the initial cap can be slightly too generous.
 *
 * **Refinement strategy (inner binary search):**
 * - Domain: cap ∈ [0, initial_cap]
 * - Invariant: at the final `lo`, every hue fits — i.e. `maxChroma(solvedL(lo), H) ≥ lo`
 *   for all H. At `hi`, at least one hue does not fit.
 * - Monotonicity: if a chroma value `mid` fits all hues, then any smaller value also fits
 *   (lowering C never tightens the gamut constraint). This guarantees the bracket closes
 *   on the true fixed-point.
 * - Epsilon: the loop exits when `hi - lo < 0.0001` (≈ 0.01% of max sRGB chroma ~0.4),
 *   or after 20 iterations (bracket width ≤ initial_cap / 2^20 ≈ 4 × 10^−7). Both
 *   thresholds are far below a visible chroma difference.
 */
export function computeChromaCaps(stops: Stop[], hues: Array<{ H: number | null }>): number[] {
  const chromaHues = hues.filter((h) => h.H !== null && h.H !== undefined) as Array<{ H: number }>;
  if (chromaHues.length === 0) return stops.map(() => 0);

  return stops.map((stop) => {
    let cap = Infinity;
    for (const hue of chromaHues) {
      const mc = maxChroma(stop.L, hue.H);
      if (mc < cap) cap = mc;
    }

    // Refine: find the fixed point where cap = min(maxChroma(solvedL, H))
    // across all hues. At each cap, solve L, check gamut at solved L.
    // Converge by binary search between the reduced cap and the initial cap.
    let lo = 0,
      hi = cap;
    for (let iter = 0; iter < 20; iter++) {
      const mid = (lo + hi) / 2;
      let allFit = true;
      for (const hue of chromaHues) {
        const solvedL = findLForTargetAPCAY(stop.apcaY, hue.H, mid);
        const mc = maxChroma(solvedL, hue.H);
        if (mc < mid) {
          allFit = false;
          break;
        }
      }
      if (allFit) lo = mid;
      else hi = mid;
      if (hi - lo < 0.0001) break;
    }
    cap = lo;

    return cap;
  });
}

// ============================================================================
// Row generation
// ============================================================================

/**
 * Generate a palette row for a single hue with per-level chroma.
 * If chromaValues is null, uses maxChroma for each color (max chroma mode).
 *
 * 'tinted': H and C are nudged toward the background tints at the extremes,
 *   interpolating the same way as the gray row (t=0 at level 100, t=1 at level 900).
 * 'neutral': H and C are fixed per the hue definition (current behaviour).
 *
 * @param cellOverrides - Per-level overrides keyed by level index (0-8): { H, C }
 */
export function generateHueRow(
  hue: number | null | undefined,
  stops: Stop[],
  chromaValues: number[] | null,
  paletteMode: PaletteMode = 'neutral',
  bgLightOklab: [number, number, number] | null = null,
  bgDarkOklab: [number, number, number] | null = null,
  cellOverrides: Record<number, { H: number; C: number }> | null = null,
  chromaMode: ChromaMode = 'even',
): GeneratedCell[] {
  return stops.map((stop, i) => {
    const { index, label, apcaY: targetY, L: initialL } = stop;
    let C: number, H: number, L: number;

    if (hue === null || hue === undefined) {
      C = 0;
      H = 0;
      L = initialL;
    } else {
      const override = cellOverrides?.[i];

      if (override) {
        // Per-cell override: use stored H and C, re-solve L to maintain APCA target.
        // Even mode: clamp C to the cross-hue ceiling.
        // Max mode: clamp C to the per-hue gamut at the solved L (two-pass: solve L,
        //   clamp C, re-solve L so the final color is within gamut).
        // paletteMode tinting is skipped — override takes precedence.
        H = override.H;
        if (chromaMode === 'even' && chromaValues) {
          C = Math.min(override.C, chromaValues[i]!);
          L = findLForTargetAPCAY(targetY, H, C);
        } else {
          L = findLForTargetAPCAY(targetY, H, override.C);
          C = Math.min(override.C, maxChroma(L, H));
          if (C < override.C) L = findLForTargetAPCAY(targetY, H, C);
        }
      } else {
        H = hue;
        if (chromaValues) {
          C = chromaValues[i]!;
          L = findLForTargetAPCAY(targetY, H, C);
        } else {
          // Max chroma mode: find L at max chroma for this hue
          L = findLForTargetAPCAYMaxChroma(targetY, H);
          C = maxChroma(L, H);
        }

        if (paletteMode === 'tinted' && bgLightOklab && bgDarkOklab) {
          // Approach C: additive OKLAB tint.
          // The bg tint at this level is interpolated between light and dark bg
          // (same t as gray row). Its a/b are added directly to the color's a/b,
          // preserving hue identity while shifting it by the background's character.
          const t = i / (stops.length - 1);
          const tintA = bgLightOklab[1] + (bgDarkOklab[1] - bgLightOklab[1]) * t;
          const tintB = bgLightOklab[2] + (bgDarkOklab[2] - bgLightOklab[2]) * t;

          const lab = oklchToOklab([L, C, H]);
          const mixedLch = oklabToOklch([lab[0], lab[1] + tintA, lab[2] + tintB]);
          H = mixedLch[2];
          // Clamp C to gamut limit for the tinted hue before re-solving L
          C = Math.min(Math.max(0, mixedLch[1]), maxChroma(L, H));
          L = findLForTargetAPCAY(targetY, H, C);
        }
      }
    }

    const srgb = oklchToSrgb([L, C, H]);
    const clamped = srgb.map((v) => Math.max(0, Math.min(1, v))) as [number, number, number];
    const hex = srgbToHex(clamped);
    const actualY = apcaY(clamped);

    return { index, label, L, C, H, srgb: clamped, hex, apcaY: actualY };
  });
}

// ============================================================================
// Gray row: interpolated between backgrounds
// ============================================================================

/**
 * Interpolate hue angle along the shortest path around the circle.
 */
function interpHue(h1: number, h2: number, t: number): number {
  let diff = h2 - h1;
  if (diff > 180) diff -= 360;
  if (diff < -180) diff += 360;
  let h = h1 + diff * t;
  if (h < 0) h += 360;
  if (h >= 360) h -= 360;
  return h;
}

/**
 * Generate the Gray row.
 *
 * 'tinted': H and C interpolate between the two background colors in OKLCH space.
 *   Level 100 picks up the light bg's tint; level 900 picks up the dark bg's tint.
 * 'neutral': pure achromatic gray at every level (C=0, H=0).
 *
 * @param grayMode
 */
export function generateGrayRow(
  stops: Stop[],
  bgLightSrgb: [number, number, number],
  bgDarkSrgb: [number, number, number],
  grayMode: GrayMode = 'tinted',
): GeneratedCell[] {
  const lightOklch = srgbToOklch(bgLightSrgb);
  const darkOklch = srgbToOklch(bgDarkSrgb);

  const lightH = lightOklch[2];
  const lightC = lightOklch[1];
  const darkH = darkOklch[2];
  const darkC = darkOklch[1];

  return stops.map((stop, i) => {
    const { index, label, apcaY: targetY } = stop;

    let H: number, C: number;
    if (grayMode === 'neutral') {
      H = 0;
      C = 0;
    } else {
      // t=0 at level 100 (lightest), t=1 at level 900 (darkest)
      const t = i / (stops.length - 1);
      H = lightC < 0.001 && darkC < 0.001 ? 0 : interpHue(lightH, darkH, t);
      C = lightC + (darkC - lightC) * t;
    }

    // Find L so the color at (L, C, H) hits the target APCA Y
    const L = findLForTargetAPCAY(targetY, H, C);

    const srgb = oklchToSrgb([L, C, H]);
    const clamped = srgb.map((v) => Math.max(0, Math.min(1, v))) as [number, number, number];
    const hex = srgbToHex(clamped);
    const actualY = apcaY(clamped);

    return { index, label, L, C, H, srgb: clamped, hex, apcaY: actualY };
  });
}

// ============================================================================
// Full palette generation
// ============================================================================

/**
 * Generate a complete APCA-based palette.
 *
 * Produces a `GeneratedPalette` with one Gray row and one row per chromatic hue.
 * All 9 level positions (100–900) are shared across rows; they are determined
 * entirely by the two background colours and the spacing mode.
 *
 * **Chroma handling:**
 * - `'even'` mode: every hue at the same level gets the same chroma value —
 *   the minimum `maxChroma` across all hues at that level (cross-hue cap).
 *   `chromaOverrides` can raise or lower individual levels, but values are
 *   always clamped to the cross-hue cap.
 * - `'max'` mode: each hue independently reaches its own gamut boundary.
 *   `chromaOverrides` are used as-is (clamping happens in sRGB space).
 *
 * **Per-cell colour overrides** (`colorOverrides`): keys are `"rowIdx,levelIdx"`
 * strings. Each override stores a `{ H, C }` pair that replaces the row's
 * default hue angle and chroma for that specific cell while still solving for
 * OKLCH lightness to maintain the APCA target.
 *
 * @param hues - Chromatic hue definitions `{ name, H }` (hue angle in degrees)
 * @param bgLightSrgb - Level 0 (lightest background) as sRGB [0, 1]; defaults to white
 * @param bgDarkSrgb - Level 1000 (darkest background) as sRGB [0, 1]; defaults to near-black
 * @param spacingMode - How intermediate levels are spaced; defaults to `'linear'`
 * @param chromaOverrides - Per-level chroma array overriding computed caps; `null` uses caps
 * @param chromaMode - `'even'` for uniform cross-hue chroma, `'max'` for per-hue maximum
 * @param grayMode - `'tinted'` interpolates background tints into gray, `'neutral'` is achromatic
 * @param paletteMode - `'tinted'` nudges chromatic hues toward background tints, `'neutral'` keeps them pure
 * @param colorOverrides - Individual cell overrides keyed by `"rowIdx,levelIdx"`
 * @returns Complete palette with rows, stops, contrast metrics, and chroma data
 */
export function generatePalette(
  hues: Array<{ name: string; H: number }>,
  bgLightSrgb: [number, number, number] = [1, 1, 1],
  bgDarkSrgb: [number, number, number] = [0.067, 0.067, 0.067],
  spacingMode: SpacingMode = 'linear',
  chromaOverrides: number[] | null = null,
  chromaMode: ChromaMode = 'even',
  grayMode: GrayMode = 'tinted',
  paletteMode: PaletteMode = 'neutral',
  colorOverrides: ColorOverrides | null = null,
): GeneratedPalette {
  const { stops, bgLight, bgDark, midpointLc } = computeAPCAStops(
    bgLightSrgb,
    bgDarkSrgb,
    spacingMode,
  );

  const grayRow: GeneratedRow = {
    name: 'Gray',
    hue: null,
    isGray: true,
    colors: generateGrayRow(stops, bgLightSrgb, bgDarkSrgb, grayMode),
  };

  // Chroma caps: computed from chromatic hues only (not gray)
  const chromaCaps = computeChromaCaps(stops, hues);

  // Per-hue chroma maxima: chromaMaxPerHue[hueIdx][levelIdx] = maxChroma for that hue at that level.
  // Used by the detail panel to set the correct slider ceiling per cell.
  const chromaMaxPerHue = hues.map(({ H }) =>
    H !== null && H !== undefined ? stops.map((stop) => maxChroma(stop.L, H)) : stops.map(() => 0),
  );

  let chromaValues: number[];
  if (chromaMode === 'max') {
    // Max chroma mode: use existing overrides/caps as starting values but do not
    // enforce the cross-hue cap — each hue can reach its own gamut maximum.
    // Colors that exceed their per-hue gamut limit are naturally clamped by sRGB
    // clipping in generateHueRow.
    chromaValues = chromaOverrides ?? chromaCaps;
  } else {
    // Even chroma mode: uniform across hues, capped to the cross-hue minimum.
    chromaValues = chromaOverrides
      ? chromaOverrides.map((v, i) => Math.min(v, chromaCaps[i]!))
      : chromaCaps;
  }

  const bgLightOklab = linearRgbToOklab(srgbToLinearRgb(bgLightSrgb));
  const bgDarkOklab = linearRgbToOklab(srgbToLinearRgb(bgDarkSrgb));

  // Chromatic hue rows
  const hueRows: GeneratedRow[] = hues.map(({ name, H }, hueIdx) => {
    // Row index in palette.rows: gray is 0, chromatic hues start at 1
    const rowIdx = hueIdx + 1;
    const cellOverrides: Record<number, { H: number; C: number }> | null = colorOverrides
      ? Object.fromEntries(
          Object.entries(colorOverrides)
            .filter(([k]) => k.startsWith(`${rowIdx},`))
            .map(([k, v]) => [parseInt(k.split(',')[1]!), v]),
        )
      : null;
    return {
      name,
      hue: H,
      colors: generateHueRow(
        H,
        stops,
        chromaValues,
        paletteMode,
        bgLightOklab,
        bgDarkOklab,
        cellOverrides,
        chromaMode,
      ),
    };
  });

  // Gray first, then chromatic hues
  const rows = [grayRow, ...hueRows];

  const totalLc = Math.abs(apcaContrastFromY(bgDark.apcaY, bgLight.apcaY));
  const stepLc = midpointLc / 5;

  return {
    rows,
    stops,
    stepLc,
    totalLc,
    midpointLc,
    bgLight,
    bgDark,
    spacingMode,
    chromaCaps,
    chromaMaxPerHue,
    chromaValues,
    chromaMode,
    grayMode,
    paletteMode,
    colorOverrides,
  };
}
