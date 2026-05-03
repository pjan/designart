import {
  aabbForPolygon,
  aabbToRect,
  pointInPolygon,
  type Circle,
  type Polygon,
  type Rect,
  type Vec2,
} from '$lib/geometry';
import type { RngLike } from '$lib/random';
import type { AttemptsOptions, BoundsOptions, CountOptions, SamplingResult, SamplingRuntime } from './types.ts';
import { inBounds } from './types.ts';

export function randomPointInRect(bounds: Rect, rng: RngLike): Vec2 {
  return {
    x: bounds.x + rng.next() * bounds.width,
    y: bounds.y + rng.next() * bounds.height,
  };
}

export function randomPointInCircle(circle: Circle, rng: RngLike): Vec2 {
  const angle = rng.next() * Math.PI * 2;
  const radius = Math.sqrt(rng.next()) * circle.radius;
  return {
    x: circle.center.x + Math.cos(angle) * radius,
    y: circle.center.y + Math.sin(angle) * radius,
  };
}

function polygonBounds(polygon: Polygon, bounds?: Rect): Rect {
  return bounds ?? aabbToRect(aabbForPolygon(polygon));
}

export function randomPointInPolygon(
  polygon: Polygon,
  rng: RngLike,
  bounds?: Rect,
  maxAttempts = 100,
): Vec2 | null {
  const searchBounds = polygonBounds(polygon, bounds);
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const point = randomPointInRect(searchBounds, rng);
    if (pointInPolygon(point, polygon.points)) return point;
  }
  return null;
}

export function randomPointsInRect(
  options: BoundsOptions & CountOptions,
  runtime: SamplingRuntime,
): Vec2[] {
  const points: Vec2[] = [];
  for (let index = 0; index < options.count; index++) {
    points.push(randomPointInRect(options.bounds, runtime.rng));
  }
  return points;
}

export function randomPointsInPolygon(
  options: { polygon: Polygon; bounds?: Rect } & CountOptions & AttemptsOptions,
  runtime: SamplingRuntime,
): SamplingResult {
  const maxAttempts = options.maxAttempts ?? options.count * 100;
  const bounds = polygonBounds(options.polygon, options.bounds);
  const points: Vec2[] = [];
  let attempts = 0;
  let rejected = 0;

  while (points.length < options.count && attempts < maxAttempts) {
    attempts++;
    const point = randomPointInRect(bounds, runtime.rng);
    if (pointInPolygon(point, options.polygon.points)) {
      points.push(point);
    } else {
      rejected++;
    }
  }

  return {
    points,
    attempts,
    rejected,
    terminatedBy: points.length >= options.count ? 'count' : 'maxAttempts',
  };
}

export function pointInRect(point: Vec2, bounds: Rect): boolean {
  return inBounds(point, bounds);
}

