import type { Circle, Polygon, Rect, Vec2 } from '$lib/geometry';
import type { RngLike } from '$lib/random';

export type PointDomain =
  | { type: 'rect'; bounds: Rect }
  | { type: 'circle'; circle: Circle }
  | { type: 'polygon'; polygon: Polygon; bounds?: Rect };

export interface SamplingRuntime {
  rng: RngLike;
}

export interface WeightedPoint extends Vec2 {
  weight?: number;
  radius?: number;
  sourceIndex?: number;
  attempt?: number;
}

export interface SamplingResult<TPoint extends Vec2 = Vec2> {
  points: TPoint[];
  attempts: number;
  rejected: number;
  terminatedBy: 'count' | 'exhausted' | 'maxAttempts';
}

export interface CountOptions {
  count: number;
}

export interface AttemptsOptions {
  maxAttempts?: number;
}

export interface BoundsOptions {
  bounds: Rect;
}

export type GridAlignment =
  | { mode: 'canvas' }
  | { mode: 'angle'; angle: number };

export type SpiralHandedness = 'cw' | 'ccw';

export type LatticeKind = 'square' | 'hex' | 'shiftedRows' | 'triangular';

export function assertPositiveFinite(value: number, name: string): void {
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`${name} must be a positive finite number`);
  }
}

export function assertNonNegativeFinite(value: number, name: string): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new Error(`${name} must be a non-negative finite number`);
  }
}

export function inBounds(point: Vec2, bounds: Rect): boolean {
  return (
    point.x >= bounds.x &&
    point.x <= bounds.x + bounds.width &&
    point.y >= bounds.y &&
    point.y <= bounds.y + bounds.height
  );
}

export function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

export function fraction(value: number): number {
  return ((value % 1) + 1) % 1;
}
