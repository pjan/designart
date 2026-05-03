import {
  difference as clipDifference,
  intersection as clipIntersection,
  setPrecision,
  union as clipUnion,
  xor as clipXor,
} from 'polyclip-ts';
import { normalizeAABB, unionAABB } from './bounds.ts';
import { pointInPolygon, signedPolygonArea } from './polygon.ts';
import type { AABB, Polygon, Vec2 } from './types.ts';

export type PolygonRing = readonly Vec2[];

export interface PolygonRegion {
  readonly outer: PolygonRing;
  readonly holes?: readonly PolygonRing[];
}

export interface PolygonSet {
  readonly regions: readonly PolygonRegion[];
}

export type PolygonBooleanInput =
  | PolygonRing
  | Polygon
  | PolygonRegion
  | PolygonSet;

export type PolygonBooleanOperation =
  | 'union'
  | 'intersection'
  | 'difference'
  | 'xor';

export interface PolygonBooleanOptions {
  readonly epsilon?: number;
  readonly clean?: boolean;
}

export type PolygonClipOptions = PolygonBooleanOptions;

type Coord = [number, number];
type ClipRing = Coord[];
type ClipPolygon = ClipRing[];
type ClipMultiPolygon = ClipPolygon[];

const DEFAULT_EPSILON = 1e-9;

export function polygonSet(regions: readonly PolygonRegion[], options: PolygonBooleanOptions = {}): PolygonSet {
  const normalized: PolygonRegion[] = [];
  for (const region of regions) {
    const outer = normalizeRing(region.outer, 'outer', options);
    if (outer.length < 3) continue;
    const holes = (region.holes ?? [])
      .map((hole) => normalizeRing(hole, 'hole', options))
      .filter((hole) => hole.length >= 3);
    normalized.push({
      outer,
      holes: holes.length > 0 ? holes : undefined,
    });
  }
  return { regions: normalized };
}

export function polygonSetFromRing(points: PolygonRing, options: PolygonBooleanOptions = {}): PolygonSet {
  return polygonSet([{ outer: points }], options);
}

export function polygonSetFromPolygon(polygon: Polygon, options: PolygonBooleanOptions = {}): PolygonSet {
  return polygonSetFromRing(polygon.points, options);
}

export function polygonSetIsEmpty(set: PolygonSet): boolean {
  return set.regions.length === 0;
}

export function polygonSetArea(set: PolygonSet): number {
  let area = 0;
  for (const region of polygonSet(set.regions).regions) {
    area += signedPolygonArea(region.outer);
    for (const hole of region.holes ?? []) area += signedPolygonArea(hole);
  }
  return Math.max(0, area);
}

export function polygonSetBounds(set: PolygonSet): AABB {
  let bounds: AABB | null = null;
  for (const region of polygonSet(set.regions).regions) {
    for (const ring of [region.outer, ...(region.holes ?? [])]) {
      const ringBounds = boundsForRing(ring);
      bounds = bounds ? unionAABB(bounds, ringBounds) : ringBounds;
    }
  }
  return bounds ?? { minX: 0, minY: 0, maxX: 0, maxY: 0 };
}

export function polygonSetContains(set: PolygonSet, point: Vec2): boolean {
  assertFinitePoint(point);
  for (const region of set.regions) {
    if (!pointInPolygon(point, region.outer)) continue;
    if ((region.holes ?? []).some((hole) => pointInPolygon(point, hole))) continue;
    return true;
  }
  return false;
}

export function polygonSetToPolygons(set: PolygonSet): Polygon[] {
  return polygonSet(set.regions).regions.map((region) => {
    if ((region.holes?.length ?? 0) > 0) {
      throw new Error('polygonSetToPolygons() cannot convert regions with holes');
    }
    return { type: 'polygon', points: cloneRing(region.outer) };
  });
}

export function polygonBoolean(
  operation: PolygonBooleanOperation,
  subject: PolygonBooleanInput,
  clip: PolygonBooleanInput,
  options: PolygonBooleanOptions = {},
): PolygonSet {
  const subjectGeom = toClipMultiPolygon(normalizeInput(subject, options));
  const clipGeom = toClipMultiPolygon(normalizeInput(clip, options));
  if (subjectGeom.length === 0) {
    return operation === 'xor' ? polygonSetFromClip(clipGeom, options) : { regions: [] };
  }
  if (clipGeom.length === 0) {
    return operation === 'intersection' ? { regions: [] } : polygonSetFromClip(subjectGeom, options);
  }

  setPrecision(options.epsilon ?? DEFAULT_EPSILON);
  const result = operation === 'union'
    ? clipUnion(subjectGeom, clipGeom)
    : operation === 'intersection'
      ? clipIntersection(subjectGeom, clipGeom)
      : operation === 'difference'
        ? clipDifference(subjectGeom, clipGeom)
        : clipXor(subjectGeom, clipGeom);
  return polygonSetFromClip(result, options);
}

export function polygonUnion(
  a: PolygonBooleanInput,
  b: PolygonBooleanInput,
  options: PolygonBooleanOptions = {},
): PolygonSet {
  return polygonBoolean('union', a, b, options);
}

export function polygonIntersection(
  a: PolygonBooleanInput,
  b: PolygonBooleanInput,
  options: PolygonBooleanOptions = {},
): PolygonSet {
  return polygonBoolean('intersection', a, b, options);
}

export function polygonDifference(
  subject: PolygonBooleanInput,
  clip: PolygonBooleanInput,
  options: PolygonBooleanOptions = {},
): PolygonSet {
  return polygonBoolean('difference', subject, clip, options);
}

export function polygonXor(
  a: PolygonBooleanInput,
  b: PolygonBooleanInput,
  options: PolygonBooleanOptions = {},
): PolygonSet {
  return polygonBoolean('xor', a, b, options);
}

export function clipPolygonToAABB(
  subject: PolygonBooleanInput,
  bounds: AABB,
  options: PolygonClipOptions = {},
): PolygonSet {
  const aabb = normalizeAABB(bounds);
  return polygonIntersection(subject, [
    { x: aabb.minX, y: aabb.minY },
    { x: aabb.maxX, y: aabb.minY },
    { x: aabb.maxX, y: aabb.maxY },
    { x: aabb.minX, y: aabb.maxY },
  ], options);
}

export function clipPolygonToPolygon(
  subject: PolygonBooleanInput,
  clip: PolygonBooleanInput,
  options: PolygonClipOptions = {},
): PolygonSet {
  return polygonIntersection(subject, clip, options);
}

function normalizeInput(input: PolygonBooleanInput, options: PolygonBooleanOptions): PolygonSet {
  if (Array.isArray(input)) return polygonSetFromRing(input, options);
  if ('regions' in input) return polygonSet(input.regions, options);
  if ('outer' in input) return polygonSet([input], options);
  if ('type' in input) return polygonSetFromPolygon(input, options);
  return polygonSetFromRing(input, options);
}

function polygonSetFromClip(geom: ClipMultiPolygon, options: PolygonBooleanOptions): PolygonSet {
  return polygonSet(geom.map((polygon) => ({
    outer: fromClipRing(polygon[0] ?? []),
    holes: polygon.slice(1).map(fromClipRing),
  })), options);
}

function toClipMultiPolygon(set: PolygonSet): ClipMultiPolygon {
  return set.regions.map((region) => [
    toClipRing(region.outer),
    ...(region.holes ?? []).map(toClipRing),
  ]);
}

function toClipRing(ring: PolygonRing): ClipRing {
  return ring.map((point) => [point.x, point.y]);
}

function fromClipRing(ring: ClipRing): PolygonRing {
  return ring.map(([x, y]) => ({ x, y }));
}

function normalizeRing(
  points: PolygonRing,
  role: 'outer' | 'hole',
  options: PolygonBooleanOptions,
): PolygonRing {
  const epsilon = options.epsilon ?? DEFAULT_EPSILON;
  const clean = options.clean ?? true;
  const ring: Vec2[] = [];
  for (const point of points) {
    assertFinitePoint(point);
    const cloned = { x: point.x, y: point.y };
    const previous = ring[ring.length - 1];
    if (!previous || !samePoint(previous, cloned, epsilon)) ring.push(cloned);
  }
  while (ring.length > 1) {
    const first = ring[0];
    const last = ring[ring.length - 1];
    if (!first || !last || !samePoint(first, last, epsilon)) break;
    ring.pop();
  }

  const cleaned = clean ? removeCollinear(ring, epsilon) : ring;
  if (cleaned.length < 3 || Math.abs(signedPolygonArea(cleaned)) <= epsilon) return [];
  const area = signedPolygonArea(cleaned);
  const shouldReverse = role === 'outer' ? area < 0 : area > 0;
  return shouldReverse ? [...cleaned].reverse() : cleaned;
}

function removeCollinear(points: readonly Vec2[], epsilon: number): Vec2[] {
  let out = points.map((point) => ({ ...point }));
  let changed = true;
  while (changed && out.length >= 3) {
    changed = false;
    const next: Vec2[] = [];
    for (let i = 0; i < out.length; i++) {
      const a = out[(i - 1 + out.length) % out.length];
      const b = out[i];
      const c = out[(i + 1) % out.length];
      if (!a || !b || !c) continue;
      const cross = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);
      if (Math.abs(cross) <= epsilon) {
        changed = true;
        continue;
      }
      next.push(b);
    }
    out = next;
  }
  return out;
}

function cloneRing(ring: PolygonRing): PolygonRing {
  return ring.map((point) => ({ ...point }));
}

function boundsForRing(ring: PolygonRing): AABB {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const point of ring) {
    minX = Math.min(minX, point.x);
    minY = Math.min(minY, point.y);
    maxX = Math.max(maxX, point.x);
    maxY = Math.max(maxY, point.y);
  }
  return { minX, minY, maxX, maxY };
}

function samePoint(a: Vec2, b: Vec2, epsilon: number): boolean {
  return Math.abs(a.x - b.x) <= epsilon && Math.abs(a.y - b.y) <= epsilon;
}

function assertFinitePoint(point: Vec2): void {
  if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) {
    throw new Error('Polygon coordinates must be finite');
  }
}
