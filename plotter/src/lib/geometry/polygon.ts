import { closestPointOnSegment, distPointToSegmentSq } from './distance.ts';
import type { Segment, Vec2 } from './types.ts';

const EPSILON = 1e-9;

export function signedPolygonArea(points: readonly Vec2[]): number {
  let area = 0;
  for (let index = 0; index < points.length; index++) {
    const start = points[index];
    const end = points[(index + 1) % points.length];
    if (!start || !end) continue;
    area += start.x * end.y - end.x * start.y;
  }
  return area / 2;
}

export function polygonArea(points: readonly Vec2[]): number {
  return Math.abs(signedPolygonArea(points));
}

export function polygonCentroid(points: readonly Vec2[]): Vec2 {
  if (points.length === 0) return { x: 0, y: 0 };
  const signedArea = signedPolygonArea(points);
  if (Math.abs(signedArea) <= Number.EPSILON) {
    let x = 0;
    let y = 0;
    for (const point of points) {
      x += point.x;
      y += point.y;
    }
    return { x: x / points.length, y: y / points.length };
  }

  let cx = 0;
  let cy = 0;
  for (let index = 0; index < points.length; index++) {
    const start = points[index];
    const end = points[(index + 1) % points.length];
    if (!start || !end) continue;
    const cross = start.x * end.y - end.x * start.y;
    cx += (start.x + end.x) * cross;
    cy += (start.y + end.y) * cross;
  }
  const factor = 1 / (6 * signedArea);
  return { x: cx * factor, y: cy * factor };
}

export function pointInPolygon(point: Vec2, polygon: readonly Vec2[]): boolean {
  let inside = false;
  for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index++) {
    const current = polygon[index];
    const prior = polygon[previous];
    if (!current || !prior) continue;
    if (
      current.y > point.y !== prior.y > point.y &&
      point.x < ((prior.x - current.x) * (point.y - current.y)) / (prior.y - current.y) + current.x
    ) {
      inside = !inside;
    }
  }
  return inside;
}

function assertFinitePoint(point: Vec2): void {
  if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) {
    throw new Error('polygon point coordinates must be finite');
  }
}

function cross(o: Vec2, a: Vec2, b: Vec2): number {
  return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
}

function pointKey(point: Vec2): string {
  return `${point.x},${point.y}`;
}

function indexed<T>(items: readonly T[], index: number, label: string): T {
  const item = items[index];
  if (!item) throw new Error(`${label} at index ${index} is missing`);
  return item;
}

function indexedPoint(points: readonly Vec2[], index: number): Vec2 {
  return indexed(points, index, 'polygon point');
}

function wrappedPoint(points: readonly Vec2[], index: number): Vec2 {
  const point = points[((index % points.length) + points.length) % points.length];
  if (!point) throw new Error(`polygon point at index ${index} is missing`);
  return point;
}

function stackPoint(points: readonly Vec2[], offsetFromEnd: number): Vec2 {
  return indexedPoint(points, points.length - offsetFromEnd);
}

export function convexHull(points: readonly Vec2[]): Vec2[] {
  for (const point of points) assertFinitePoint(point);

  const unique = new Map<string, Vec2>();
  for (const point of points) unique.set(pointKey(point), { x: point.x, y: point.y });

  const sorted = [...unique.values()].sort((a, b) => (a.x === b.x ? a.y - b.y : a.x - b.x));
  if (sorted.length < 3) return [];

  const lower: Vec2[] = [];
  for (const point of sorted) {
    while (lower.length >= 2 && cross(stackPoint(lower, 2), stackPoint(lower, 1), point) <= 0) {
      lower.pop();
    }
    lower.push(point);
  }

  const upper: Vec2[] = [];
  for (let index = sorted.length - 1; index >= 0; index--) {
    const point = indexedPoint(sorted, index);
    while (upper.length >= 2 && cross(stackPoint(upper, 2), stackPoint(upper, 1), point) <= 0) {
      upper.pop();
    }
    upper.push(point);
  }

  lower.pop();
  upper.pop();
  const hull = lower.concat(upper);
  return hull.length >= 3 && Math.abs(signedPolygonArea(hull)) > EPSILON ? hull : [];
}

export function polygonPerimeter(points: readonly Vec2[]): number {
  if (points.length < 2) return 0;
  let perimeter = 0;
  for (const edge of polygonEdges(points)) {
    perimeter += Math.hypot(edge.b.x - edge.a.x, edge.b.y - edge.a.y);
  }
  return perimeter;
}

export function isConvex(points: readonly Vec2[]): boolean {
  if (points.length < 3) return false;
  let sign = 0;
  for (let index = 0; index < points.length; index++) {
    const a = wrappedPoint(points, index);
    const b = wrappedPoint(points, index + 1);
    const c = wrappedPoint(points, index + 2);
    const turn = cross(a, b, c);
    if (Math.abs(turn) <= EPSILON) return false;
    const currentSign = Math.sign(turn);
    if (sign === 0) sign = currentSign;
    else if (currentSign !== sign) return false;
  }
  return true;
}

export function isClockwise(points: readonly Vec2[]): boolean {
  return signedPolygonArea(points) > 0;
}

export function polygonEdges(points: readonly Vec2[]): Segment[] {
  if (points.length < 2) return [];
  return points.map((point, index) => ({
    a: point,
    b: wrappedPoint(points, index + 1),
  }));
}

export function polygonContainsWithBoundary(
  point: Vec2,
  polygon: readonly Vec2[],
  epsilon = EPSILON,
): boolean {
  if (pointInPolygon(point, polygon)) return true;
  const epsilonSq = epsilon * epsilon;
  return polygonEdges(polygon).some((edge) => distPointToSegmentSq(point, edge) <= epsilonSq);
}

export function closestPointOnPolygon(
  point: Vec2,
  polygon: readonly Vec2[],
): { point: Vec2; distanceSq: number; edgeIndex: number } {
  let closest = { point: { x: 0, y: 0 }, distanceSq: Infinity, edgeIndex: -1 };
  const edges = polygonEdges(polygon);
  for (let index = 0; index < edges.length; index++) {
    const edge = indexed(edges, index, 'polygon edge');
    const candidate = closestPointOnSegment(point, edge);
    const dx = point.x - candidate.x;
    const dy = point.y - candidate.y;
    const distanceSq = dx * dx + dy * dy;
    if (distanceSq < closest.distanceSq) {
      closest = { point: candidate, distanceSq, edgeIndex: index };
    }
  }
  return closest;
}
