import type { Rect, Vec2 } from '$lib/geometry';
import type { RandomStream } from '$lib/random';

// ─── Types ────────────────────────────────────────────────────────────────────

export type StreamlineBoundaryMode = 'stop' | 'wrap' | 'reflect' | 'reset' | 'kill';

export interface StreamlineBoundaryPolicy {
  readonly mode: StreamlineBoundaryMode;
  readonly bounds: Rect;
  readonly padding?: number;
  readonly reset?: (point: Vec2, direction: 'forward' | 'backward', rng?: RandomStream) => Vec2;
  readonly rng?: RandomStream;
}

// ─── Result of applying a boundary check ──────────────────────────────────────

export type BoundaryAction =
  | { type: 'continue'; x: number; y: number; angle: number }
  | { type: 'stop' }
  | { type: 'kill' };

// ─── Helpers ──────────────────────────────────────────────────────────────────

function isInsidePaddedBounds(x: number, y: number, bounds: Rect, padding: number): boolean {
  return (
    x >= bounds.x + padding &&
    x <= bounds.x + bounds.width - padding &&
    y >= bounds.y + padding &&
    y <= bounds.y + bounds.height - padding
  );
}

function wrapCoordinate(value: number, min: number, size: number): number {
  const offset = value - min;
  return min + ((offset % size) + size) % size;
}

function reflectCoordinate(
  value: number,
  min: number,
  max: number,
): { value: number; reflected: boolean } {
  if (value < min) {
    return { value: min + (min - value), reflected: true };
  }
  if (value > max) {
    return { value: max - (value - max), reflected: true };
  }
  return { value, reflected: false };
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Apply a boundary policy to a candidate point.
 *
 * Returns a BoundaryAction indicating whether to continue (possibly with
 * adjusted coordinates/angle), stop, or kill the trace.
 */
export function applyBoundaryPolicy(
  policy: StreamlineBoundaryPolicy,
  candidateX: number,
  candidateY: number,
  travelAngle: number,
  direction: 'forward' | 'backward',
): BoundaryAction {
  const { bounds, padding = 0 } = policy;

  if (isInsidePaddedBounds(candidateX, candidateY, bounds, padding)) {
    return { type: 'continue', x: candidateX, y: candidateY, angle: travelAngle };
  }

  const minX = bounds.x + padding;
  const maxX = bounds.x + bounds.width - padding;
  const minY = bounds.y + padding;
  const maxY = bounds.y + bounds.height - padding;

  switch (policy.mode) {
    case 'stop':
      return { type: 'stop' };

    case 'kill':
      return { type: 'kill' };

    case 'wrap': {
      const wx = wrapCoordinate(candidateX, minX, maxX - minX);
      const wy = wrapCoordinate(candidateY, minY, maxY - minY);
      return { type: 'continue', x: wx, y: wy, angle: travelAngle };
    }

    case 'reflect': {
      const rx = reflectCoordinate(candidateX, minX, maxX);
      const ry = reflectCoordinate(candidateY, minY, maxY);
      let angle = travelAngle;
      // Reflect the perpendicular component: flip x-component if x hit, y-component if y hit
      if (rx.reflected) {
        angle = Math.PI - angle;
      }
      if (ry.reflected) {
        angle = -angle;
      }
      return { type: 'continue', x: rx.value, y: ry.value, angle };
    }

    case 'reset': {
      if (policy.reset) {
        const newPoint = policy.reset(
          { x: candidateX, y: candidateY },
          direction,
          policy.rng,
        );
        return { type: 'continue', x: newPoint.x, y: newPoint.y, angle: travelAngle };
      }
      // No reset callback: fall back to stop
      return { type: 'stop' };
    }
  }
}
