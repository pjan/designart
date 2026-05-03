import type { Vec2 } from '$lib/geometry';
import type { ScalarField, ScalarSampler, WarpPointOptions, WarpPolylineOptions } from './types.ts';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function resolveSampler(sampler: ScalarSampler | ScalarField): ScalarSampler {
  if (typeof sampler === 'function') return sampler;
  return sampler.sample;
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Displace a single point using a scalar sampler.
 *
 * - `axis: 'angle'` (default): scalar value is interpreted as an angle offset.
 *   The point is displaced by `amount` in the direction of the scalar value * 2pi.
 * - `axis: 'xy'`: scalar provides x displacement; `ySampler` (or same sampler)
 *   provides y displacement.
 *
 * If the sampler returns NaN, the original point is preserved.
 */
export function warpPoint(
  point: Vec2,
  sampler: ScalarSampler | ScalarField,
  options: WarpPointOptions,
): Vec2 {
  const { amount, scale = 1, axis = 'angle' } = options;
  const fn = resolveSampler(sampler);
  const sx = point.x * scale;
  const sy = point.y * scale;

  if (axis === 'angle') {
    const value = fn(sx, sy);
    if (!Number.isFinite(value)) return point;
    const angle = value * Math.PI * 2;
    return {
      x: point.x + Math.cos(angle) * amount,
      y: point.y + Math.sin(angle) * amount,
    };
  }

  // axis === 'xy'
  const xValue = fn(sx, sy);
  const yFn = options.ySampler
    ? resolveSampler(options.ySampler)
    : fn;
  // Offset y sampling to avoid correlation when using the same sampler
  const yValue = options.ySampler
    ? yFn(sx, sy)
    : yFn(sx + 1000, sy + 1000);

  return {
    x: Number.isFinite(xValue) ? point.x + xValue * amount : point.x,
    y: Number.isFinite(yValue) ? point.y + yValue * amount : point.y,
  };
}

/**
 * Warp each point in a polyline using a scalar sampler.
 *
 * When `preserveEndpoints` is true, the first and last points are not displaced.
 */
export function warpPolyline(
  path: readonly Vec2[],
  sampler: ScalarSampler | ScalarField,
  options: WarpPolylineOptions,
): readonly Vec2[] {
  if (path.length === 0) return [];
  const { preserveEndpoints = false } = options;
  const lastIndex = path.length - 1;

  return path.map((point, index) => {
    if (preserveEndpoints && (index === 0 || index === lastIndex)) {
      return point;
    }
    return warpPoint(point, sampler, options);
  });
}
