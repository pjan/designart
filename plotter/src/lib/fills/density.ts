import { clamp01, mapRange } from '$lib/math';
import type { Vec2 } from '$lib/geometry';
import type { RandomStream } from '$lib/random';
import type { FillDensitySource } from './types.ts';

export function sampleFillDensity(source: FillDensitySource | undefined, point: Vec2): number {
  if (!source) return 1;
  if (source.type === 'constant') return finiteUnit(source.value);

  const raw = source.field.sample(point.x, point.y, 0);
  if (!Number.isFinite(raw)) return 0;
  const min = source.min ?? 0;
  const max = source.max ?? 1;
  const mapped = min === max
    ? raw >= max ? 1 : 0
    : mapRange(raw, min, max, 0, 1);
  const value = source.invert ? 1 - mapped : mapped;
  return finiteUnit(value);
}

export function acceptFillDensity(source: FillDensitySource | undefined, point: Vec2, rng: RandomStream): boolean {
  return rng.next() <= sampleFillDensity(source, point);
}

function finiteUnit(value: number): number {
  return Number.isFinite(value) ? clamp01(value) : 0;
}
