import type { ParticleBuffer, SimulationBounds, SimulationRuntime } from './types.ts';

export const EPSILON = 1e-9;

export function assertPositiveInteger(value: number, name: string): void {
  if (!Number.isInteger(value) || value <= 0) throw new Error(`${name} must be a positive integer`);
}

export function assertFiniteNumber(value: number, name: string): void {
  if (!Number.isFinite(value)) throw new Error(`${name} must be finite`);
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function rangeValue(value: number | readonly [min: number, max: number] | undefined, fallback: number, runtime?: SimulationRuntime): number {
  if (value === undefined) return fallback;
  if (typeof value === 'number') return value;
  const min = Math.min(value[0], value[1]);
  const max = Math.max(value[0], value[1]);
  return runtime ? runtime.rng.float(min, max) : (min + max) * 0.5;
}

export function activeCount(buffer: ParticleBuffer): number {
  let count = 0;
  for (let index = 0; index < buffer.count; index++) if (buffer.active[index] === 1) count++;
  return count;
}

export function isInsideBounds(x: number, y: number, bounds: SimulationBounds, padding = 0): boolean {
  return (
    x >= bounds.x - padding &&
    y >= bounds.y - padding &&
    x <= bounds.x + bounds.width + padding &&
    y <= bounds.y + bounds.height + padding
  );
}

export function wrapValue(value: number, min: number, max: number): number {
  const span = max - min;
  if (span <= 0) return min;
  return ((((value - min) % span) + span) % span) + min;
}

export function limitPair(x: number, y: number, maxLength: number): { x: number; y: number } {
  if (!Number.isFinite(maxLength) || maxLength <= 0) return { x: 0, y: 0 };
  const lengthSq = x * x + y * y;
  if (lengthSq <= maxLength * maxLength || lengthSq <= EPSILON) return { x, y };
  const scale = maxLength / Math.sqrt(lengthSq);
  return { x: x * scale, y: y * scale };
}

export function distanceSq(ax: number, ay: number, bx: number, by: number): number {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}
