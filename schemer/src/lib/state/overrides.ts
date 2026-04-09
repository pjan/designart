/**
 * Centralized color override management.
 *
 * Color overrides let users pin specific H and C values for individual palette
 * cells. The generator re-solves L to maintain APCA contrast when overrides are set.
 *
 * Override key format: "${hueIdx},${levelIdx}" (hueIdx 0 = Gray row).
 */

import {
  hexToSrgb,
  srgbToOklch,
  oklchToSrgb,
  srgbToLinearRgb,
  linearRgbToOklab,
} from '../color/oklch.js';
import { maxChroma } from '../color/gamut.js';
import { findLForTargetAPCAY } from '../palette/generator.js';
import type { ColorOverrides, GeneratedPalette, Hue, OverrideKey } from '../types.js';

/** Minimal shape of the app state that override functions mutate/read. */
interface OverrideState {
  hues: Hue[];
  colorOverrides: ColorOverrides | null;
  palette: GeneratedPalette;
}

// ============================================================================
// OKLab distance helper
// ============================================================================

function oklabDist(srgb1: [number, number, number], srgb2: [number, number, number]): number {
  const [l1, a1, b1] = linearRgbToOklab(srgbToLinearRgb(srgb1));
  const [l2, a2, b2] = linearRgbToOklab(srgbToLinearRgb(srgb2));
  return Math.hypot(l1 - l2, a1 - a2, b1 - b2);
}

// ============================================================================
// Hue name helper
// ============================================================================

const HUE_NAMES: Array<[number, string]> = [
  [18, 'Pink'],
  [38, 'Red'],
  [55, 'Orange'],
  [75, 'Amber'],
  [98, 'Yellow'],
  [125, 'Lime'],
  [148, 'Green'],
  [168, 'Emerald'],
  [192, 'Teal'],
  [215, 'Cyan'],
  [245, 'Sky'],
  [265, 'Blue'],
  [285, 'Indigo'],
  [305, 'Violet'],
  [325, 'Purple'],
  [345, 'Magenta'],
  [360, 'Pink'],
];

export function hueNameFromAngle(H: number): string {
  const h = ((H % 360) + 360) % 360;
  for (const [max, name] of HUE_NAMES) {
    if (h < max) return name;
  }
  return 'Red';
}

// ============================================================================
// Override management
// ============================================================================

/**
 * Apply or clear a single cell override in state.colorOverrides.
 *
 * Handles even/max chroma mode clamping and no-op detection:
 * - In even mode, if H matches the row hue and C is at/above the ceiling, the
 *   override is removed (it would have no effect on the generated color).
 * - C is always clamped to the appropriate ceiling (cross-hue cap in even mode,
 *   per-hue gamut max in max mode).
 */
export function applyOverride(
  state: OverrideState,
  hueIdx: number,
  levelIdx: number,
  override: { H: number; C: number } | null,
): void {
  if (override === null) {
    if (state.colorOverrides) {
      delete state.colorOverrides[`${hueIdx},${levelIdx}`];
      if (Object.keys(state.colorOverrides).length === 0) state.colorOverrides = null;
    }
    return;
  }

  const isEven = state.palette.chromaMode === 'even';
  const rowHue = state.palette.rows[hueIdx]?.hue;
  const currentL = state.palette.rows[hueIdx]?.colors[levelIdx]?.L;
  const cCeil = isEven
    ? state.palette.chromaValues?.[levelIdx]
    : currentL != null
      ? maxChroma(currentL, override.H)
      : null;
  const clampedC = cCeil != null ? Math.min(override.C, cCeil) : override.C;

  // Even mode only: if H is unchanged and C is at/above the ceiling, no-op → clear.
  if (isEven && override.H === rowHue && cCeil != null && clampedC >= cCeil) {
    if (state.colorOverrides) {
      delete state.colorOverrides[`${hueIdx},${levelIdx}`];
      if (Object.keys(state.colorOverrides).length === 0) state.colorOverrides = null;
    }
    return;
  }

  if (!state.colorOverrides) state.colorOverrides = {};
  state.colorOverrides[`${hueIdx},${levelIdx}`] = { H: override.H, C: clampedC };
}

/**
 * Clear all overrides for a given row (hueIdx).
 */
export function clearRowOverrides(state: OverrideState, rowIdx: number): void {
  if (!state.colorOverrides) return;
  for (const key of Object.keys(state.colorOverrides) as OverrideKey[]) {
    if (key.startsWith(`${rowIdx},`)) delete state.colorOverrides[key];
  }
  if (Object.keys(state.colorOverrides).length === 0) state.colorOverrides = null;
}

/**
 * Apply a key color hex to a hue entry in state:
 * - Extracts H and C from the input color.
 * - Finds the palette level whose generated output is closest to the input in OKLab.
 * - Stores a colorOverride at that level if C differs from the even-chroma value.
 */
export function applyKeyColor(
  state: OverrideState,
  idx: number,
  hex: string,
  updateFn: () => void,
): void {
  const srgb = hexToSrgb(hex);
  const [, C, H] = srgbToOklch(srgb);

  const isFirstKeyColor = !state.hues[idx]!.keyColor;
  state.hues[idx]!.keyColor = hex;
  state.hues[idx]!.H = Math.round(H);

  if (isFirstKeyColor) {
    state.hues[idx]!.name = hueNameFromAngle(Math.round(H));
  }

  if (state.palette) {
    // Clear stale overrides for this row before pinning the new level.
    const rowIdx = idx + 1;
    clearRowOverrides(state, rowIdx);

    // Try all stops; pick the level whose generated output is OKLab-closest to input.
    let bestLevel = 0,
      bestDist = Infinity;
    for (let i = 0; i < state.palette.stops.length; i++) {
      const stop = state.palette.stops[i]!;
      const evenCi = state.palette.chromaValues?.[i] ?? state.palette.chromaCaps[i]!;
      const effC = state.palette.chromaMode === 'even' ? Math.min(C, evenCi) : C;
      const L = findLForTargetAPCAY(stop.apcaY, H, effC);
      const candidate = oklchToSrgb([L, effC, H]).map((v) => Math.max(0, Math.min(1, v))) as [
        number,
        number,
        number,
      ];
      const dist = oklabDist(srgb, candidate);
      if (dist < bestDist) {
        bestDist = dist;
        bestLevel = i;
      }
    }

    const evenC = state.palette.chromaValues?.[bestLevel] ?? state.palette.chromaCaps[bestLevel]!;
    const effectiveC = state.palette.chromaMode === 'even' ? Math.min(C, evenC) : C;

    if (Math.abs(effectiveC - evenC) > 0.001) {
      if (!state.colorOverrides) state.colorOverrides = {};
      state.colorOverrides[`${rowIdx},${bestLevel}`] = { H: Math.round(H), C: effectiveC };
    }
  }

  updateFn();
}
