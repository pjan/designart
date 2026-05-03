import { signedPolygonArea } from './polygon.ts';
import type { Vec2 } from './types.ts';

const EPSILON = 1e-9;

export type PolygonOffsetJoin = 'miter' | 'bevel' | 'round';

export interface PolygonOffsetOptions {
  readonly join?: PolygonOffsetJoin;
  readonly miterLimit?: number;
  readonly arcSegments?: number;
}

export interface RoundCornerOptions {
  readonly segments?: number;
}

interface OffsetLine {
  readonly a: Vec2;
  readonly b: Vec2;
  readonly normal: Vec2;
}

function clonePoints(points: readonly Vec2[]): Vec2[] {
  return points.map((point) => ({ x: point.x, y: point.y }));
}

function lineIntersection(a1: Vec2, a2: Vec2, b1: Vec2, b2: Vec2): Vec2 | null {
  const dax = a2.x - a1.x;
  const day = a2.y - a1.y;
  const dbx = b2.x - b1.x;
  const dby = b2.y - b1.y;
  const denominator = dax * dby - day * dbx;
  if (Math.abs(denominator) <= EPSILON) return null;
  const t = ((b1.x - a1.x) * dby - (b1.y - a1.y) * dbx) / denominator;
  return { x: a1.x + dax * t, y: a1.y + day * t };
}

function edgeOffsetLine(a: Vec2, b: Vec2, distance: number, orientation: number): OffsetLine {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length = Math.hypot(dx, dy);
  if (length <= EPSILON) {
    return { a: { ...a }, b: { ...b }, normal: { x: 0, y: 0 } };
  }
  const normal = orientation >= 0
    ? { x: dy / length, y: -dx / length }
    : { x: -dy / length, y: dx / length };
  return {
    a: { x: a.x + normal.x * distance, y: a.y + normal.y * distance },
    b: { x: b.x + normal.x * distance, y: b.y + normal.y * distance },
    normal,
  };
}

function pushIfDistinct(points: Vec2[], point: Vec2): void {
  const previous = points[points.length - 1];
  if (!previous || Math.hypot(previous.x - point.x, previous.y - point.y) > EPSILON) {
    points.push(point);
  }
}

function indexed<T>(items: readonly T[], index: number, label: string): T {
  const item = items[index];
  if (!item) throw new Error(`${label} at index ${index} is missing`);
  return item;
}

function wrapped<T>(items: readonly T[], index: number, label: string): T {
  return indexed(items, ((index % items.length) + items.length) % items.length, label);
}

function signedAngularDelta(start: number, end: number, clockwise: boolean): number {
  if (clockwise) {
    let delta = start - end;
    while (delta < 0) delta += Math.PI * 2;
    return -delta;
  }
  let delta = end - start;
  while (delta < 0) delta += Math.PI * 2;
  return delta;
}

function appendRoundJoin(
  out: Vec2[],
  vertex: Vec2,
  from: Vec2,
  to: Vec2,
  radius: number,
  clockwise: boolean,
  segments: number,
): void {
  if (radius <= EPSILON) {
    pushIfDistinct(out, to);
    return;
  }
  const start = Math.atan2(from.y - vertex.y, from.x - vertex.x);
  const end = Math.atan2(to.y - vertex.y, to.x - vertex.x);
  const delta = signedAngularDelta(start, end, clockwise);
  const count = Math.max(1, Math.floor(segments));
  for (let index = 0; index <= count; index++) {
    const angle = start + (delta * index) / count;
    pushIfDistinct(out, {
      x: vertex.x + Math.cos(angle) * radius,
      y: vertex.y + Math.sin(angle) * radius,
    });
  }
}

export function polygonOffset(
  points: readonly Vec2[],
  distance: number,
  options: PolygonOffsetOptions = {},
): Vec2[] {
  if (distance === 0) return clonePoints(points);
  if (points.length < 3) return [];
  const area = signedPolygonArea(points);
  if (Math.abs(area) <= EPSILON) return [];

  const join = options.join ?? 'miter';
  const miterLimit = options.miterLimit ?? 2;
  const arcSegments = options.arcSegments ?? 8;
  const orientation = Math.sign(area);
  const lines = points.map((point, index) =>
    edgeOffsetLine(point, wrapped(points, index + 1, 'polygon point'), distance, orientation),
  );
  const out: Vec2[] = [];
  const roundClockwise = orientation > 0 ? distance > 0 : distance < 0;

  for (let index = 0; index < points.length; index++) {
    const previous = wrapped(lines, index - 1, 'offset line');
    const current = indexed(lines, index, 'offset line');
    const vertex = indexed(points, index, 'polygon point');
    const bevelA = previous.b;
    const bevelB = current.a;
    const intersection = lineIntersection(previous.a, previous.b, current.a, current.b);

    if (join === 'round') {
      appendRoundJoin(out, vertex, bevelA, bevelB, Math.abs(distance), roundClockwise, arcSegments);
    } else if (join === 'bevel' || !intersection) {
      pushIfDistinct(out, bevelA);
      pushIfDistinct(out, bevelB);
    } else {
      const miterLength = Math.hypot(intersection.x - vertex.x, intersection.y - vertex.y);
      if (miterLength <= Math.abs(distance) * miterLimit + EPSILON) {
        pushIfDistinct(out, intersection);
      } else {
        pushIfDistinct(out, bevelA);
        pushIfDistinct(out, bevelB);
      }
    }
  }

  if (out.length >= 2) {
    const first = indexed(out, 0, 'output point');
    const last = indexed(out, out.length - 1, 'output point');
    if (Math.hypot(first.x - last.x, first.y - last.y) <= EPSILON) out.pop();
  }

  return out.length >= 3 && Math.abs(signedPolygonArea(out)) > EPSILON ? out : [];
}

export function polygonShrink(
  points: readonly Vec2[],
  distance: number,
  options?: PolygonOffsetOptions,
): Vec2[] {
  return polygonOffset(points, -distance, options);
}

export function roundPolygonCorners(
  points: readonly Vec2[],
  radius: number,
  options: RoundCornerOptions = {},
): Vec2[] {
  if (points.length < 3 || radius <= 0) return clonePoints(points);
  const segments = Math.max(1, Math.floor(options.segments ?? 8));
  const out: Vec2[] = [];
  const orientation = Math.sign(signedPolygonArea(points)) || 1;

  for (let index = 0; index < points.length; index++) {
    const previous = wrapped(points, index - 1, 'polygon point');
    const current = indexed(points, index, 'polygon point');
    const next = wrapped(points, index + 1, 'polygon point');
    const prevLength = Math.hypot(current.x - previous.x, current.y - previous.y);
    const nextLength = Math.hypot(next.x - current.x, next.y - current.y);
    const r = Math.min(radius, prevLength * 0.5, nextLength * 0.5);
    if (r <= EPSILON || prevLength <= EPSILON || nextLength <= EPSILON) {
      pushIfDistinct(out, { ...current });
      continue;
    }

    const from = {
      x: current.x + ((previous.x - current.x) / prevLength) * r,
      y: current.y + ((previous.y - current.y) / prevLength) * r,
    };
    const to = {
      x: current.x + ((next.x - current.x) / nextLength) * r,
      y: current.y + ((next.y - current.y) / nextLength) * r,
    };
    appendRoundJoin(out, current, from, to, r, orientation < 0, segments);
  }

  return out;
}
