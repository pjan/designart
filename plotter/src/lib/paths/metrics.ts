import type { AABB, Vec2 } from '$lib/geometry';
import type { ArcLengthTable, Polyline, SamplingOptions } from './types.ts';
import { clonePoint, dist } from './types.ts';

const AREA_EPSILON = 1e-9;

function segmentCount(points: Polyline, closed = false): number {
  if (points.length < 2) return 0;
  return closed ? points.length : points.length - 1;
}

function nextIndex(index: number, points: Polyline): number {
  return (index + 1) % points.length;
}

export function polylineLength(points: Polyline, options: SamplingOptions = {}): number {
  let total = 0;
  const count = segmentCount(points, options.closed);
  for (let i = 0; i < count; i++) {
    const a = points[i];
    const b = points[nextIndex(i, points)];
    if (!a || !b) continue;
    total += dist(a, b);
  }
  return total;
}

export function buildArcLengthTable(points: Polyline, options: SamplingOptions = {}): ArcLengthTable {
  const segmentLengths: number[] = [];
  const cumulative = [0];
  let totalLength = 0;
  const count = segmentCount(points, options.closed);
  for (let i = 0; i < count; i++) {
    const a = points[i];
    const b = points[nextIndex(i, points)];
    const length = a && b ? dist(a, b) : 0;
    segmentLengths.push(length);
    totalLength += length;
    cumulative.push(totalLength);
  }
  return {
    points,
    cumulative,
    totalLength,
    segmentLengths,
  };
}

export function boundsOfPolyline(points: Polyline): AABB {
  if (points.length === 0) return { minX: 0, minY: 0, maxX: 0, maxY: 0 };
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const point of points) {
    minX = Math.min(minX, point.x);
    minY = Math.min(minY, point.y);
    maxX = Math.max(maxX, point.x);
    maxY = Math.max(maxY, point.y);
  }
  return { minX, minY, maxX, maxY };
}

export function centroidOfPolyline(points: Polyline): Vec2 {
  if (points.length === 0) return { x: 0, y: 0 };
  let x = 0;
  let y = 0;
  for (const point of points) {
    x += point.x;
    y += point.y;
  }
  return { x: x / points.length, y: y / points.length };
}

export function signedArea(points: Polyline): number {
  if (points.length < 3) return 0;
  let area2 = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[nextIndex(i, points)];
    if (!a || !b) continue;
    area2 += a.x * b.y - b.x * a.y;
  }
  return area2 / 2;
}

export function windingDirection(points: Polyline): 'cw' | 'ccw' | 'degenerate' {
  const area = signedArea(points);
  if (Math.abs(area) <= AREA_EPSILON) return 'degenerate';
  return area > 0 ? 'ccw' : 'cw';
}

function isLeft(a: Vec2, b: Vec2, p: Vec2): number {
  return (b.x - a.x) * (p.y - a.y) - (p.x - a.x) * (b.y - a.y);
}

export function containsPoint(points: Polyline, point: Vec2): boolean {
  if (points.length < 3) return false;
  let winding = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[nextIndex(i, points)];
    if (!a || !b) continue;
    if (a.y <= point.y) {
      if (b.y > point.y && isLeft(a, b, point) > 0) winding++;
    } else if (b.y <= point.y && isLeft(a, b, point) < 0) {
      winding--;
    }
  }
  return winding !== 0;
}

export function clonePolyline(points: Polyline): Vec2[] {
  return points.map(clonePoint);
}

