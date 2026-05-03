import { normalizeAABB } from './bounds.ts';
import type { AABB, Arc, Circle, Line, Ray, Segment, Vec2 } from './types.ts';

const EPSILON = 1e-9;
const TWO_PI = Math.PI * 2;

export type IntersectionKind = 'none' | 'tangent' | 'intersect';

export interface RayShapeIntersection {
  readonly kind: IntersectionKind;
  readonly points: readonly Vec2[];
  readonly t: readonly number[];
}

export interface CircleCircleIntersection {
  readonly kind: 'none' | 'tangent' | 'intersect' | 'coincident';
  readonly points: readonly Vec2[];
}

function pointAt(origin: Vec2, direction: Vec2, t: number): Vec2 {
  return { x: origin.x + direction.x * t, y: origin.y + direction.y * t };
}

function result(entries: Array<{ point: Vec2; t: number }>): RayShapeIntersection {
  const unique = entries
    .sort((a, b) => a.t - b.t)
    .filter((entry, index, all) => {
      const previous = all[index - 1];
      return index === 0 || !previous || Math.abs(entry.t - previous.t) > EPSILON;
    });
  return {
    kind: unique.length === 0 ? 'none' : unique.length === 1 ? 'tangent' : 'intersect',
    points: unique.map((entry) => entry.point),
    t: unique.map((entry) => entry.t),
  };
}

function lineCircleEntries(origin: Vec2, direction: Vec2, circle: Circle): Array<{ point: Vec2; t: number }> {
  const a = direction.x * direction.x + direction.y * direction.y;
  if (a <= EPSILON) return [];
  const ox = origin.x - circle.center.x;
  const oy = origin.y - circle.center.y;
  const b = 2 * (ox * direction.x + oy * direction.y);
  const c = ox * ox + oy * oy - circle.radius * circle.radius;
  const discriminant = b * b - 4 * a * c;
  if (discriminant < -EPSILON) return [];
  if (Math.abs(discriminant) <= EPSILON) {
    const t = -b / (2 * a);
    return [{ point: pointAt(origin, direction, t), t }];
  }
  const root = Math.sqrt(discriminant);
  const t1 = (-b - root) / (2 * a);
  const t2 = (-b + root) / (2 * a);
  return [
    { point: pointAt(origin, direction, t1), t: t1 },
    { point: pointAt(origin, direction, t2), t: t2 },
  ];
}

export function rayCircleIntersection(ray: Ray, circle: Circle): RayShapeIntersection {
  return result(lineCircleEntries(ray.origin, ray.direction, circle).filter((entry) => entry.t >= -EPSILON));
}

export function lineCircleIntersection(line: Line, circle: Circle): RayShapeIntersection {
  const direction = { x: line.b.x - line.a.x, y: line.b.y - line.a.y };
  return result(lineCircleEntries(line.a, direction, circle));
}

export function segmentCircleIntersection(segment: Segment, circle: Circle): RayShapeIntersection {
  const direction = { x: segment.b.x - segment.a.x, y: segment.b.y - segment.a.y };
  return result(lineCircleEntries(segment.a, direction, circle).filter((entry) =>
    entry.t >= -EPSILON && entry.t <= 1 + EPSILON,
  ));
}

export function rayAABBIntersection(ray: Ray, aabb: AABB): RayShapeIntersection {
  const box = normalizeAABB(aabb);
  const dx = ray.direction.x;
  const dy = ray.direction.y;
  if (Math.abs(dx) <= EPSILON && Math.abs(dy) <= EPSILON) return result([]);

  let tMin = -Infinity;
  let tMax = Infinity;

  if (Math.abs(dx) <= EPSILON) {
    if (ray.origin.x < box.minX - EPSILON || ray.origin.x > box.maxX + EPSILON) return result([]);
  } else {
    const tx1 = (box.minX - ray.origin.x) / dx;
    const tx2 = (box.maxX - ray.origin.x) / dx;
    tMin = Math.max(tMin, Math.min(tx1, tx2));
    tMax = Math.min(tMax, Math.max(tx1, tx2));
  }

  if (Math.abs(dy) <= EPSILON) {
    if (ray.origin.y < box.minY - EPSILON || ray.origin.y > box.maxY + EPSILON) return result([]);
  } else {
    const ty1 = (box.minY - ray.origin.y) / dy;
    const ty2 = (box.maxY - ray.origin.y) / dy;
    tMin = Math.max(tMin, Math.min(ty1, ty2));
    tMax = Math.min(tMax, Math.max(ty1, ty2));
  }

  if (tMax < tMin - EPSILON || tMax < -EPSILON) return result([]);
  const entries = [];
  if (tMin >= -EPSILON) entries.push({ point: pointAt(ray.origin, ray.direction, Math.max(0, tMin)), t: Math.max(0, tMin) });
  if (tMax >= -EPSILON) entries.push({ point: pointAt(ray.origin, ray.direction, Math.max(0, tMax)), t: Math.max(0, tMax) });
  return result(entries);
}

export function circleIntersections(c1: Circle, c2: Circle): CircleCircleIntersection {
  const dx = c2.center.x - c1.center.x;
  const dy = c2.center.y - c1.center.y;
  const d = Math.hypot(dx, dy);
  if (d <= EPSILON && Math.abs(c1.radius - c2.radius) <= EPSILON) return { kind: 'coincident', points: [] };
  if (d <= EPSILON) return { kind: 'none', points: [] };
  if (d > c1.radius + c2.radius + EPSILON) return { kind: 'none', points: [] };
  if (d < Math.abs(c1.radius - c2.radius) - EPSILON) return { kind: 'none', points: [] };

  const a = (c1.radius * c1.radius - c2.radius * c2.radius + d * d) / (2 * d);
  const hSq = c1.radius * c1.radius - a * a;
  const px = c1.center.x + (a * dx) / d;
  const py = c1.center.y + (a * dy) / d;
  if (Math.abs(hSq) <= EPSILON) return { kind: 'tangent', points: [{ x: px, y: py }] };
  if (hSq < 0) return { kind: 'none', points: [] };
  const h = Math.sqrt(hSq);
  const rx = -dy / d;
  const ry = dx / d;
  return {
    kind: 'intersect',
    points: [
      { x: px + rx * h, y: py + ry * h },
      { x: px - rx * h, y: py - ry * h },
    ],
  };
}

function normalizeAnglePositive(angle: number): number {
  return ((angle % TWO_PI) + TWO_PI) % TWO_PI;
}

function ccwExtent(start: number, end: number): number {
  const raw = end - start;
  if (Math.abs(raw) >= TWO_PI) return TWO_PI;
  return normalizeAnglePositive(raw);
}

function angleOnArc(angle: number, start: number, extent: number): boolean {
  if (extent >= TWO_PI - EPSILON) return true;
  const delta = normalizeAnglePositive(angle - start);
  return delta <= extent + EPSILON;
}

function arcPoint(arc: Arc, angle: number): Vec2 {
  return {
    x: arc.center.x + Math.cos(angle) * arc.radius,
    y: arc.center.y + Math.sin(angle) * arc.radius,
  };
}

export function arcBounds(arc: Arc): AABB {
  const start = arc.startAngle;
  const extent = ccwExtent(arc.startAngle, arc.endAngle);
  const angles = [start, start + extent];
  for (const angle of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
    if (angleOnArc(angle, start, extent)) angles.push(angle);
  }
  const points = angles.map((angle) => arcPoint(arc, angle));
  return {
    minX: Math.min(...points.map((point) => point.x)),
    minY: Math.min(...points.map((point) => point.y)),
    maxX: Math.max(...points.map((point) => point.x)),
    maxY: Math.max(...points.map((point) => point.y)),
  };
}

export function arcToPolyline(arc: Arc, segments?: number): Vec2[] {
  const extent = ccwExtent(arc.startAngle, arc.endAngle);
  const count = Math.max(1, Math.floor(segments ?? Math.max(4, Math.round((extent / TWO_PI) * 64))));
  return Array.from({ length: count + 1 }, (_, index) => {
    const angle = arc.startAngle + (extent * index) / count;
    return arcPoint(arc, angle);
  });
}
