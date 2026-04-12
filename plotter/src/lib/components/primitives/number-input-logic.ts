/**
 * Pure logic for NumberInput component.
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
 * Apply one step in a given direction, rounding to avoid floating point drift.
 * direction: 1 = increment, -1 = decrement.
 */
export function applyStep(
  value: number,
  step: number,
  direction: 1 | -1,
  min: number,
  max: number,
): number {
  const decimals = autoDecimals(step);
  const factor = Math.pow(10, decimals);
  const raw = value + direction * step;
  const rounded = Math.round(raw * factor) / factor;
  return clamp(rounded, min, max);
}

/**
 * Parse a text input value to a number.
 * Returns null for empty, whitespace-only, or non-numeric input.
 */
export function parseInput(text: string): number | null {
  if (!text || !text.trim()) return null;
  const n = parseFloat(text);
  return isNaN(n) ? null : n;
}

/**
 * Format a number for display with a fixed number of decimal places.
 */
export function formatValue(value: number, decimals: number): string {
  return value.toFixed(decimals);
}
