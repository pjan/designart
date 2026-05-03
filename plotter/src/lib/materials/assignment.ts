import type { Hsl01 } from '$lib/color';
import type { ScalarField, ScalarFieldStats } from '$lib/scalarfield';
import { computeScalarFieldStats } from '$lib/scalarfield';
import type { RandomStream } from '$lib/random';
import type { DirectionalLightnessOffsets, MaterialColorJitter, MaterialNoiseCache, MaterialNoiseStats } from './types.ts';

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

export function createMaterialNoiseCache(): MaterialNoiseCache {
  return { byTension: new Map(), byScale: new Map(), byKey: new Map() };
}

export function normalizedNoiseAt(options: {
  readonly field: ScalarField;
  readonly x: number;
  readonly y: number;
  readonly scale: number;
  readonly cache: MaterialNoiseCache;
  readonly bounds: { readonly minX: number; readonly minY: number; readonly maxX: number; readonly maxY: number } | { readonly x: number; readonly y: number; readonly width: number; readonly height: number };
}): number {
  const key = `${options.scale}:${boundsKey(options.bounds)}`;
  let stats = options.cache.byKey.get(key);
  if (!stats) {
    stats = statsForField(options.field, options.bounds, options.scale);
    options.cache.byKey.set(key, stats);
    options.cache.byScale.set(options.scale, stats);
  }
  const raw = options.field.sample(options.x / options.scale, options.y / options.scale);
  return stats.max === stats.min ? 0 : clamp01((raw - stats.min) / (stats.max - stats.min));
}

function boundsKey(bounds: { readonly minX?: number; readonly minY?: number; readonly maxX?: number; readonly maxY?: number; readonly x?: number; readonly y?: number; readonly width?: number; readonly height?: number }): string {
  return `${bounds.minX ?? bounds.x ?? 0},${bounds.minY ?? bounds.y ?? 0},${bounds.maxX ?? ((bounds.x ?? 0) + (bounds.width ?? 0))},${bounds.maxY ?? ((bounds.y ?? 0) + (bounds.height ?? 0))}`;
}

function statsForField(
  field: ScalarField,
  bounds: { readonly minX?: number; readonly minY?: number; readonly maxX?: number; readonly maxY?: number; readonly x?: number; readonly y?: number; readonly width?: number; readonly height?: number },
  scale: number,
): MaterialNoiseStats {
  const minX = bounds.minX ?? bounds.x ?? 0;
  const minY = bounds.minY ?? bounds.y ?? 0;
  const maxX = bounds.maxX ?? (minX + (bounds.width ?? 1));
  const maxY = bounds.maxY ?? (minY + (bounds.height ?? 1));
  const stats: ScalarFieldStats = computeScalarFieldStats(
    {
      sample: (x, y) => field.sample(x / scale, y / scale),
      metadata: field.metadata,
    },
    { x: minX, y: minY, width: maxX - minX, height: maxY - minY },
    32,
    32,
  );
  return { min: stats.min, max: stats.max, mean: stats.mean };
}

export function applyHslMaterialJitter(
  color: Hsl01,
  jitter: MaterialColorJitter,
  runtime: { readonly rng: RandomStream },
): Hsl01 {
  return [
    clamp01(color[0] + runtime.rng.float(-(jitter.hue ?? 0), jitter.hue ?? 0)),
    clamp01(color[1] + runtime.rng.float(-(jitter.saturation ?? 0), jitter.saturation ?? 0)),
    clamp01(color[2] + runtime.rng.float(-(jitter.lightness ?? 0), jitter.lightness ?? 0)),
  ];
}

export function applyDirectionalLightnessOffset<TLabel extends string>(
  color: Hsl01,
  label: TLabel | undefined,
  offsets: DirectionalLightnessOffsets<TLabel>,
): Hsl01 {
  return [
    color[0],
    color[1],
    clamp01(color[2] + (label ? (offsets.labels[label] ?? offsets.fallback ?? 0) : (offsets.fallback ?? 0))),
  ];
}

export function tangentDirectionLabel<TLabel extends string>(
  tangent: { readonly x: number; readonly y: number },
  labels: readonly TLabel[],
  offsetRadians = 0,
): TLabel {
  if (labels.length === 0) throw new Error('tangentDirectionLabel requires at least one label');
  const angle = Math.atan2(tangent.y, tangent.x) + offsetRadians;
  const sector = Math.round(angle / (Math.PI * 2 / labels.length));
  const label = labels[((sector % labels.length) + labels.length) % labels.length];
  if (label === undefined) throw new Error('tangentDirectionLabel resolved an invalid label');
  return label;
}
