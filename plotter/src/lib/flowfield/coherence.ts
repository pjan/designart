import type { Rect } from '$lib/geometry';
import type { ComputedField, FieldSample } from './evaluate.ts';
import { sampleField } from './evaluate.ts';
import type { FieldSampler } from './streamline.ts';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface FieldCoherenceOptions {
  readonly bounds: Rect;
  readonly samples?: number;
  readonly spacing?: number;
  readonly radius?: number;
  readonly maxAngleDelta?: number;
  readonly minCoherence?: number;
}

export interface FieldCoherenceResult {
  readonly coherent: boolean;
  readonly score: number;
  readonly samples: number;
  readonly failures: number;
  readonly maxObservedDelta: number;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function isComputedField(value: FieldSampler | ComputedField): value is ComputedField {
  return (
    typeof (value as ComputedField).angleCols === 'number' &&
    (value as ComputedField).angles instanceof Float32Array
  );
}

function sampleAt(field: FieldSampler | ComputedField, x: number, y: number): FieldSample | null {
  try {
    if (isComputedField(field)) {
      return sampleField(field, x, y);
    }
    const s = field.sample(x, y);
    if (s == null || !Number.isFinite(s.angle) || !Number.isFinite(s.speed)) return null;
    return s;
  } catch {
    return null;
  }
}

function angleDifference(a: number, b: number): number {
  let diff = a - b;
  while (diff > Math.PI) diff -= 2 * Math.PI;
  while (diff < -Math.PI) diff += 2 * Math.PI;
  return Math.abs(diff);
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Measure angular coherence of a field by sampling nearby point pairs
 * and checking how much their angles differ.
 */
export function fieldCoherence(
  field: ComputedField | FieldSampler,
  options: FieldCoherenceOptions,
): FieldCoherenceResult {
  const { bounds } = options;
  const sampleCount = options.samples ?? 200;
  const spacing = options.spacing ?? Math.min(bounds.width, bounds.height) / 20;
  const radius = options.radius ?? spacing;
  const maxAngleDelta = options.maxAngleDelta ?? Math.PI / 4;
  const minCoherence = options.minCoherence ?? 0.8;

  let testedCount = 0;
  let failures = 0;
  let maxObservedDelta = 0;

  // Deterministic grid-based sampling pattern
  const cols = Math.max(1, Math.ceil(Math.sqrt(sampleCount * bounds.width / bounds.height)));
  const rows = Math.max(1, Math.ceil(sampleCount / cols));
  const stepX = bounds.width / (cols + 1);
  const stepY = bounds.height / (rows + 1);

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      if (testedCount >= sampleCount) break;

      const x = bounds.x + stepX * (col + 1);
      const y = bounds.y + stepY * (row + 1);

      const center = sampleAt(field, x, y);
      if (!center) {
        failures++;
        testedCount++;
        continue;
      }

      // Test 4 neighbors (up, down, left, right)
      const offsets = [
        { dx: radius, dy: 0 },
        { dx: -radius, dy: 0 },
        { dx: 0, dy: radius },
        { dx: 0, dy: -radius },
      ];

      let localFailure = false;
      for (const { dx, dy } of offsets) {
        const nx = x + dx;
        const ny = y + dy;
        if (
          nx < bounds.x || nx > bounds.x + bounds.width ||
          ny < bounds.y || ny > bounds.y + bounds.height
        ) continue;

        const neighbor = sampleAt(field, nx, ny);
        if (!neighbor) continue;

        const delta = angleDifference(center.angle, neighbor.angle);
        if (delta > maxObservedDelta) maxObservedDelta = delta;
        if (delta > maxAngleDelta) {
          localFailure = true;
        }
      }

      if (localFailure) failures++;
      testedCount++;
    }
  }

  const score = testedCount > 0 ? 1 - failures / testedCount : 0;
  return {
    coherent: score >= minCoherence,
    score,
    samples: testedCount,
    failures,
    maxObservedDelta,
  };
}

/**
 * Quick boolean coherence check with default thresholds.
 */
export function isFieldCoherent(
  field: ComputedField | FieldSampler,
  options: FieldCoherenceOptions,
): boolean {
  return fieldCoherence(field, options).coherent;
}

/**
 * Deep coherence check — more samples and tighter neighborhood.
 */
export function isFieldCoherentDeep(
  field: ComputedField | FieldSampler,
  options: FieldCoherenceOptions,
): boolean {
  const deepOptions: FieldCoherenceOptions = {
    ...options,
    samples: (options.samples ?? 200) * 4,
    radius: (options.radius ?? Math.min(options.bounds.width, options.bounds.height) / 20) * 0.5,
  };
  return fieldCoherence(field, deepOptions).coherent;
}
