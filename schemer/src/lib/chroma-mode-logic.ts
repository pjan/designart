/**
 * Pure logic for chroma mode switching.
 * Extracted for testability.
 */

import type { ColorOverrides, OverrideKey } from './types.js';

/**
 * Find override keys whose chroma exceeds the per-level cap.
 * Used when switching from "max" to "even" chroma mode to identify
 * overrides that would be invalid under even-chroma constraints.
 */
export function findOverridesExceedingCaps(
  colorOverrides: ColorOverrides | null,
  chromaCaps: number[],
): OverrideKey[] {
  if (!colorOverrides) return [];
  return (Object.keys(colorOverrides) as OverrideKey[]).filter((key) => {
    const levelIdx = parseInt(key.split(',')[1]!);
    return colorOverrides[key]!.C > (chromaCaps[levelIdx] ?? Infinity);
  });
}
