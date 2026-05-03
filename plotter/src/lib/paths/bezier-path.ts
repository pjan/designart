import type { CubicBezier } from '$lib/geometry';
import {
  adaptiveCubicBezierToPolyline,
  cubicBezierToPolyline,
} from '$lib/geometry';
import type { BezierPathOptions, Polyline } from './types.ts';
import { dist } from './types.ts';

const DEFAULT_RESOLUTION = 32;
const DEFAULT_DUPLICATE_EPSILON = 1e-10;

function indexed<T>(items: readonly T[], index: number, label: string): T {
  const item = items[index];
  if (!item) throw new Error(`${label} at index ${index} is missing`);
  return item;
}

export function polylineFromCubicBeziers(
  beziers: readonly CubicBezier[],
  options?: BezierPathOptions,
): Polyline {
  if (beziers.length === 0) return [];

  const policy = options?.duplicatePointPolicy ?? 'drop';
  const result: { x: number; y: number }[] = [];

  for (let i = 0; i < beziers.length; i++) {
    const bezier = indexed(beziers, i, 'bezier');
    let segment: { x: number; y: number }[];

    if (options?.adaptiveTolerance !== undefined) {
      segment = adaptiveCubicBezierToPolyline(bezier, {
        tolerance: options.adaptiveTolerance,
      });
    } else {
      segment = cubicBezierToPolyline(bezier, {
        segments: options?.resolution ?? DEFAULT_RESOLUTION,
      });
    }

    if (i === 0) {
      result.push(...segment);
    } else {
      // Skip first point of subsequent segments if it duplicates the last point
      const start = policy === 'drop' && result.length > 0 && segment.length > 0
        && dist(indexed(result, result.length - 1, 'result point'), indexed(segment, 0, 'segment point')) < DEFAULT_DUPLICATE_EPSILON
        ? 1
        : 0;
      for (let j = start; j < segment.length; j++) {
        result.push(indexed(segment, j, 'segment point'));
      }
    }
  }

  return result;
}
