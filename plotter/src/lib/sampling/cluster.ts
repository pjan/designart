import type { Vec2 } from '$lib/geometry';
import type { BoundsOptions, CountOptions, SamplingRuntime } from './types.ts';
import { assertPositiveFinite, inBounds } from './types.ts';

export interface ClusteredPointsOptions extends BoundsOptions, CountOptions {
  centers: readonly Vec2[];
  clusterSize?: number;
  radius: number;
}

export function clusteredPoints(
  options: ClusteredPointsOptions,
  runtime: SamplingRuntime,
): Vec2[] {
  assertPositiveFinite(options.radius, 'radius');
  const clusterSize = options.clusterSize ?? 4;
  const points: Vec2[] = [];

  for (const center of options.centers) {
    for (let index = 0; index < clusterSize && points.length < options.count; index++) {
      const angle = runtime.rng.next() * Math.PI * 2;
      const radius = Math.sqrt(runtime.rng.next()) * options.radius;
      const point = {
        x: center.x + Math.cos(angle) * radius,
        y: center.y + Math.sin(angle) * radius,
      };
      if (inBounds(point, options.bounds)) points.push(point);
    }
    if (points.length >= options.count) break;
  }

  return points;
}

