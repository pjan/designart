/**
 * Pure logic for GradientSlider component.
 */

/**
 * Clamp a value to [min, max].
 */
export function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/**
 * Auto-detect decimal places from a step value.
 */
export function autoDecimals(step: number): number {
  const s = step.toString();
  const dot = s.indexOf('.');
  return dot === -1 ? 0 : s.length - dot - 1;
}

/**
 * Compute the CSS calc() expression for thumb position.
 * Thumb is 18px wide (9px inset each side).
 */
export function thumbPosition(value: number, min: number, max: number): string {
  const ratio = max === min ? 0 : (value - min) / (max - min);
  return `calc(9px + ${ratio} * (100% - 18px))`;
}

/**
 * Convert a pointer X position on the track to a stepped, clamped value.
 */
export function pointerToValue(
  clientX: number,
  trackLeft: number,
  trackWidth: number,
  min: number,
  max: number,
  step: number,
): number {
  const thumbRadius = 9;
  const usable = trackWidth - thumbRadius * 2;
  const px = clientX - trackLeft - thumbRadius;
  const ratio = Math.max(0, Math.min(1, usable > 0 ? px / usable : 0));
  const raw = min + ratio * (max - min);
  const stepped = Math.round(raw / step) * step;
  return clamp(stepped, min, max);
}
