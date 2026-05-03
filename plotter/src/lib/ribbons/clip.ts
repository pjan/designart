/* eslint-disable @typescript-eslint/no-non-null-assertion --
   Clipping loops guard non-empty arrays before indexed access. */
import { normalizeAABB } from '$lib/geometry';
import type { AABB, Vec2 } from '$lib/geometry';
import type { RibbonPolygon, RibbonSpine } from './types.ts';

interface ClippedSegment {
  readonly a: Vec2;
  readonly b: Vec2;
}

export function clipRibbonSpineToAABB(
  spine: RibbonSpine,
  bounds: AABB,
): readonly RibbonSpine[] {
  if (spine.length < 2) return [];
  const box = normalizeAABB(bounds);
  const fragments: Vec2[][] = [];
  let current: Vec2[] = [];

  for (let i = 0; i < spine.length - 1; i++) {
    const clipped = clipSegment(spine[i]!, spine[i + 1]!, box);
    if (!clipped) {
      if (current.length >= 2) fragments.push(current);
      current = [];
      continue;
    }

    if (current.length === 0 || !samePoint(current[current.length - 1]!, clipped.a)) {
      if (current.length >= 2 && !samePoint(current[current.length - 1]!, clipped.a)) {
        fragments.push(current);
        current = [];
      }
      current.push(clipped.a);
    }
    current.push(clipped.b);
  }

  if (current.length >= 2) fragments.push(current);
  return fragments;
}

export function clipRibbonPolygonToAABB(
  polygon: RibbonPolygon,
  bounds: AABB,
): readonly Vec2[] {
  const box = normalizeAABB(bounds);
  let points = polygon.points.map(p => ({ x: p.x, y: p.y }));
  points = clipAgainst(points, p => p.x >= box.minX, (a, b) => intersectVertical(a, b, box.minX));
  points = clipAgainst(points, p => p.x <= box.maxX, (a, b) => intersectVertical(a, b, box.maxX));
  points = clipAgainst(points, p => p.y >= box.minY, (a, b) => intersectHorizontal(a, b, box.minY));
  points = clipAgainst(points, p => p.y <= box.maxY, (a, b) => intersectHorizontal(a, b, box.maxY));
  return points;
}

function clipSegment(a: Vec2, b: Vec2, bounds: AABB): ClippedSegment | null {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  let t0 = 0;
  let t1 = 1;

  const accept = (p: number, q: number): boolean => {
    if (Math.abs(p) <= 1e-12) return q >= 0;
    const r = q / p;
    if (p < 0) {
      if (r > t1) return false;
      if (r > t0) t0 = r;
    } else {
      if (r < t0) return false;
      if (r < t1) t1 = r;
    }
    return true;
  };

  if (
    !accept(-dx, a.x - bounds.minX) ||
    !accept(dx, bounds.maxX - a.x) ||
    !accept(-dy, a.y - bounds.minY) ||
    !accept(dy, bounds.maxY - a.y)
  ) {
    return null;
  }

  return {
    a: { x: a.x + dx * t0, y: a.y + dy * t0 },
    b: { x: a.x + dx * t1, y: a.y + dy * t1 },
  };
}

function clipAgainst(
  input: readonly Vec2[],
  inside: (point: Vec2) => boolean,
  intersect: (a: Vec2, b: Vec2) => Vec2,
): Vec2[] {
  if (input.length === 0) return [];
  const output: Vec2[] = [];
  let prev = input[input.length - 1]!;
  let prevInside = inside(prev);
  for (const curr of input) {
    const currInside = inside(curr);
    if (currInside) {
      if (!prevInside) output.push(intersect(prev, curr));
      output.push(curr);
    } else if (prevInside) {
      output.push(intersect(prev, curr));
    }
    prev = curr;
    prevInside = currInside;
  }
  return output;
}

function intersectVertical(a: Vec2, b: Vec2, x: number): Vec2 {
  const dx = b.x - a.x;
  const t = Math.abs(dx) <= 1e-12 ? 0 : (x - a.x) / dx;
  return { x, y: a.y + (b.y - a.y) * t };
}

function intersectHorizontal(a: Vec2, b: Vec2, y: number): Vec2 {
  const dy = b.y - a.y;
  const t = Math.abs(dy) <= 1e-12 ? 0 : (y - a.y) / dy;
  return { x: a.x + (b.x - a.x) * t, y };
}

function samePoint(a: Vec2, b: Vec2): boolean {
  return Math.abs(a.x - b.x) <= 1e-9 && Math.abs(a.y - b.y) <= 1e-9;
}
