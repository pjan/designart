/**
 * Pure logic for the Slider component.
 *
 * Re-exports the shared pointer/position utilities from gradient-slider-logic,
 * and adds fill-style helpers specific to the Slider's visual variants.
 */

export { clamp, autoDecimals, thumbPosition, pointerToValue } from '$color/ui/gradient-slider-logic.js';

/**
 * Convert a value to a 0–100 fill percentage along the track.
 * Clamps to [0, 100]; returns 0 when min === max.
 */
export function fillPercent(value: number, min: number, max: number): number {
  if (max === min) return 0;
  return Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100));
}

/**
 * Build the CSS background-image string for the track.
 *
 * - When `gradient` is provided it is returned unchanged (used by colour pickers).
 * - Otherwise a linear-gradient expresses filled/unfilled regions.
 *
 * `origin` controls where the fill begins:
 *   'start'  — fill from the beginning toward the thumb (default).
 *              Use for absolute values (e.g. 0 → 100%).
 *   'center' — fill outward from the 50% midpoint.
 *              Use for offset/deviation values (e.g. -100 → 0 → +100).
 *   'end'    — fill from the thumb toward the end.
 *              Use for "remaining" or inverse representations.
 *
 * `origin` is ignored in range mode (the fill is always between the two thumbs).
 */
export function trackFillStyle(
  range: boolean,
  value: number,
  valueLow: number,
  valueHigh: number,
  min: number,
  max: number,
  gradient: string,
  orientation: 'horizontal' | 'vertical',
  origin: 'start' | 'center' | 'end' = 'start',
): string {
  if (gradient) return gradient;

  const dir = orientation === 'horizontal' ? 'to right' : 'to top';
  const accent = 'var(--accent)';
  const empty = 'var(--border)';

  if (range) {
    // Range mode: fill between the two thumbs; origin does not apply.
    const lo = fillPercent(valueLow, min, max);
    const hi = fillPercent(valueHigh, min, max);
    return `linear-gradient(${dir}, ${empty} 0%, ${empty} ${lo}%, ${accent} ${lo}%, ${accent} ${hi}%, ${empty} ${hi}%, ${empty} 100%)`;
  }

  const pct = fillPercent(value, min, max);

  if (origin === 'end') {
    // Fill from the thumb toward the end.
    return `linear-gradient(${dir}, ${empty} 0%, ${empty} ${pct}%, ${accent} ${pct}%, ${accent} 100%)`;
  }

  if (origin === 'center') {
    // Fill outward from the 50% midpoint.
    const lo = Math.min(pct, 50);
    const hi = Math.max(pct, 50);
    if (lo === hi) {
      return `linear-gradient(${dir}, ${empty} 0%, ${empty} 100%)`;
    }
    return `linear-gradient(${dir}, ${empty} 0%, ${empty} ${lo}%, ${accent} ${lo}%, ${accent} ${hi}%, ${empty} ${hi}%, ${empty} 100%)`;
  }

  // origin === 'start' (default): fill from the beginning toward the thumb.
  return `linear-gradient(${dir}, ${accent} 0%, ${accent} ${pct}%, ${empty} ${pct}%, ${empty} 100%)`;
}
