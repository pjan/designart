import type { Segment, Vec2 } from './types.ts';

const EPSILON = Number.EPSILON;

export function distPointToPointXY(ax: number, ay: number, bx: number, by: number): number {
  return Math.hypot(ax - bx, ay - by);
}

export function closestPointOnSegmentXY(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): Vec2 {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return { x: x1, y: y1 };
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return { x: x1 + dx * t, y: y1 + dy * t };
}

export function distPointToSegmentSqXY(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): number {
  const closest = closestPointOnSegmentXY(px, py, x1, y1, x2, y2);
  const dx = px - closest.x;
  const dy = py - closest.y;
  return dx * dx + dy * dy;
}

export function distPointToSegmentXY(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): number {
  return Math.sqrt(distPointToSegmentSqXY(px, py, x1, y1, x2, y2));
}

function orientation(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
): number {
  return (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
}

function onSegment(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
): boolean {
  return (
    bx <= Math.max(ax, cx) + EPSILON &&
    bx + EPSILON >= Math.min(ax, cx) &&
    by <= Math.max(ay, cy) + EPSILON &&
    by + EPSILON >= Math.min(ay, cy)
  );
}

export function segmentsProperlyIntersectXY(
  ax1: number,
  ay1: number,
  ax2: number,
  ay2: number,
  bx1: number,
  by1: number,
  bx2: number,
  by2: number,
): boolean {
  const o1 = orientation(ax1, ay1, ax2, ay2, bx1, by1);
  const o2 = orientation(ax1, ay1, ax2, ay2, bx2, by2);
  const o3 = orientation(bx1, by1, bx2, by2, ax1, ay1);
  const o4 = orientation(bx1, by1, bx2, by2, ax2, ay2);
  return o1 * o2 < 0 && o3 * o4 < 0;
}

export function segmentsIntersectXY(
  ax1: number,
  ay1: number,
  ax2: number,
  ay2: number,
  bx1: number,
  by1: number,
  bx2: number,
  by2: number,
): boolean {
  const o1 = orientation(ax1, ay1, ax2, ay2, bx1, by1);
  const o2 = orientation(ax1, ay1, ax2, ay2, bx2, by2);
  const o3 = orientation(bx1, by1, bx2, by2, ax1, ay1);
  const o4 = orientation(bx1, by1, bx2, by2, ax2, ay2);

  if (o1 * o2 < 0 && o3 * o4 < 0) return true;
  if (Math.abs(o1) <= EPSILON && onSegment(ax1, ay1, bx1, by1, ax2, ay2)) return true;
  if (Math.abs(o2) <= EPSILON && onSegment(ax1, ay1, bx2, by2, ax2, ay2)) return true;
  if (Math.abs(o3) <= EPSILON && onSegment(bx1, by1, ax1, ay1, bx2, by2)) return true;
  if (Math.abs(o4) <= EPSILON && onSegment(bx1, by1, ax2, ay2, bx2, by2)) return true;
  return false;
}

export function distSegmentToSegmentXY(
  ax1: number,
  ay1: number,
  ax2: number,
  ay2: number,
  bx1: number,
  by1: number,
  bx2: number,
  by2: number,
): number {
  if (segmentsIntersectXY(ax1, ay1, ax2, ay2, bx1, by1, bx2, by2)) return 0;
  return Math.sqrt(Math.min(
    distPointToSegmentSqXY(ax1, ay1, bx1, by1, bx2, by2),
    distPointToSegmentSqXY(ax2, ay2, bx1, by1, bx2, by2),
    distPointToSegmentSqXY(bx1, by1, ax1, ay1, ax2, ay2),
    distPointToSegmentSqXY(bx2, by2, ax1, ay1, ax2, ay2),
  ));
}

export function distPointToPoint(a: Vec2, b: Vec2): number {
  return distPointToPointXY(a.x, a.y, b.x, b.y);
}

export function closestPointOnSegment(point: Vec2, segment: Segment): Vec2 {
  return closestPointOnSegmentXY(point.x, point.y, segment.a.x, segment.a.y, segment.b.x, segment.b.y);
}

export function distPointToSegment(point: Vec2, segment: Segment): number {
  return distPointToSegmentXY(point.x, point.y, segment.a.x, segment.a.y, segment.b.x, segment.b.y);
}

export function distPointToSegmentSq(point: Vec2, segment: Segment): number {
  return distPointToSegmentSqXY(point.x, point.y, segment.a.x, segment.a.y, segment.b.x, segment.b.y);
}

export function segmentsIntersect(a: Segment, b: Segment): boolean {
  return segmentsIntersectXY(a.a.x, a.a.y, a.b.x, a.b.y, b.a.x, b.a.y, b.b.x, b.b.y);
}

export function segmentsProperlyIntersect(a: Segment, b: Segment): boolean {
  return segmentsProperlyIntersectXY(a.a.x, a.a.y, a.b.x, a.b.y, b.a.x, b.a.y, b.b.x, b.b.y);
}

export function distSegmentToSegment(a: Segment, b: Segment): number {
  return distSegmentToSegmentXY(a.a.x, a.a.y, a.b.x, a.b.y, b.a.x, b.a.y, b.b.x, b.b.y);
}
