import { clamp01 } from '$lib/math';
import type { AABB, Vec2 } from './types.ts';
import {
  vec2Add,
  vec2Clone,
  vec2Dist,
  vec2Dot,
  vec2Lerp,
  vec2Length,
  vec2LengthSq,
  vec2Normalize,
  vec2Perpendicular,
  vec2Scale,
  vec2Sub,
} from './vec2.ts';

export interface QuadraticBezier {
  p0: Vec2;
  c: Vec2;
  p1: Vec2;
}

export interface CubicBezier {
  p0: Vec2;
  c0: Vec2;
  c1: Vec2;
  p1: Vec2;
}

export interface BezierPolylineOptions {
  readonly segments?: number;
  readonly includeStart?: boolean;
  readonly includeEnd?: boolean;
}

export interface BezierAdaptiveOptions {
  readonly tolerance?: number;
  readonly maxDepth?: number;
  readonly includeStart?: boolean;
  readonly includeEnd?: boolean;
}

const EPSILON = 1e-12;
const DEFAULT_POLYLINE_SEGMENTS = 32;
const DEFAULT_ADAPTIVE_TOLERANCE = 0.5;
const DEFAULT_ADAPTIVE_MAX_DEPTH = 12;
const DEFAULT_NORMAL_FALLBACK: Vec2 = { x: 0, y: -1 };

const GAUSS_LEGENDRE_ABSCISSAE = [
  0.06405689286260563,
  0.1911188674736163,
  0.3150426796961634,
  0.4337935076260451,
  0.5454214713888396,
  0.6480936519369755,
  0.7401241915785544,
  0.8200019859739029,
  0.8864155270044011,
  0.9382745520027328,
  0.9747285559713095,
  0.9951872199970213,
] as const;

const GAUSS_LEGENDRE_WEIGHTS = [
  0.12793819534675216,
  0.1258374563468283,
  0.12167047292780339,
  0.1155056680537256,
  0.10744427011596563,
  0.09761865210411388,
  0.08619016153195327,
  0.0733464814110803,
  0.05929858491543678,
  0.0442774388174198,
  0.028531388628933663,
  0.0123412297999872,
] as const;

export function quadraticBezier(p0: Vec2, c: Vec2, p1: Vec2): QuadraticBezier {
  return { p0: vec2Clone(p0), c: vec2Clone(c), p1: vec2Clone(p1) };
}

export function cubicBezier(p0: Vec2, c0: Vec2, c1: Vec2, p1: Vec2): CubicBezier {
  return { p0: vec2Clone(p0), c0: vec2Clone(c0), c1: vec2Clone(c1), p1: vec2Clone(p1) };
}

export function quadraticBezierClone(curve: QuadraticBezier): QuadraticBezier {
  return quadraticBezier(curve.p0, curve.c, curve.p1);
}

export function cubicBezierClone(curve: CubicBezier): CubicBezier {
  return cubicBezier(curve.p0, curve.c0, curve.c1, curve.p1);
}

export function quadraticBezierReverse(curve: QuadraticBezier): QuadraticBezier {
  return quadraticBezier(curve.p1, curve.c, curve.p0);
}

export function cubicBezierReverse(curve: CubicBezier): CubicBezier {
  return cubicBezier(curve.p1, curve.c1, curve.c0, curve.p0);
}

export function cubicBezierFromQuadratic(curve: QuadraticBezier): CubicBezier {
  return cubicBezier(
    curve.p0,
    vec2Lerp(curve.p0, curve.c, 2 / 3),
    vec2Lerp(curve.p1, curve.c, 2 / 3),
    curve.p1,
  );
}

export function quadraticBezierPoint(curve: QuadraticBezier, t: number): Vec2 {
  const mt = 1 - t;
  return {
    x: mt * mt * curve.p0.x + 2 * mt * t * curve.c.x + t * t * curve.p1.x,
    y: mt * mt * curve.p0.y + 2 * mt * t * curve.c.y + t * t * curve.p1.y,
  };
}

export function cubicBezierPoint(curve: CubicBezier, t: number): Vec2 {
  const mt = 1 - t;
  const mt2 = mt * mt;
  const t2 = t * t;
  return {
    x: mt2 * mt * curve.p0.x + 3 * mt2 * t * curve.c0.x + 3 * mt * t2 * curve.c1.x + t2 * t * curve.p1.x,
    y: mt2 * mt * curve.p0.y + 3 * mt2 * t * curve.c0.y + 3 * mt * t2 * curve.c1.y + t2 * t * curve.p1.y,
  };
}

export function quadraticBezierTangent(curve: QuadraticBezier, t: number): Vec2 {
  const mt = 1 - t;
  return {
    x: 2 * mt * (curve.c.x - curve.p0.x) + 2 * t * (curve.p1.x - curve.c.x),
    y: 2 * mt * (curve.c.y - curve.p0.y) + 2 * t * (curve.p1.y - curve.c.y),
  };
}

export function cubicBezierTangent(curve: CubicBezier, t: number): Vec2 {
  const mt = 1 - t;
  return {
    x: 3 * mt * mt * (curve.c0.x - curve.p0.x) + 6 * mt * t * (curve.c1.x - curve.c0.x) + 3 * t * t * (curve.p1.x - curve.c1.x),
    y: 3 * mt * mt * (curve.c0.y - curve.p0.y) + 6 * mt * t * (curve.c1.y - curve.c0.y) + 3 * t * t * (curve.p1.y - curve.c1.y),
  };
}

export function quadraticBezierNormal(curve: QuadraticBezier, t: number, fallback: Vec2 = DEFAULT_NORMAL_FALLBACK): Vec2 {
  return normalFromTangent(quadraticBezierTangent(curve, t), fallback);
}

export function cubicBezierNormal(curve: CubicBezier, t: number, fallback: Vec2 = DEFAULT_NORMAL_FALLBACK): Vec2 {
  return normalFromTangent(cubicBezierTangent(curve, t), fallback);
}

export function quadraticBezierBounds(curve: QuadraticBezier): AABB {
  const points = [curve.p0, curve.p1];
  const tx = quadraticDerivativeRoot(curve.p0.x, curve.c.x, curve.p1.x);
  const ty = quadraticDerivativeRoot(curve.p0.y, curve.c.y, curve.p1.y);
  if (isInteriorT(tx)) points.push(quadraticBezierPoint(curve, tx));
  if (isInteriorT(ty)) points.push(quadraticBezierPoint(curve, ty));
  return aabbForPoints(points);
}

export function cubicBezierBounds(curve: CubicBezier): AABB {
  const points = [curve.p0, curve.p1];
  for (const t of cubicDerivativeRoots(curve.p0.x, curve.c0.x, curve.c1.x, curve.p1.x)) {
    if (isInteriorT(t)) points.push(cubicBezierPoint(curve, t));
  }
  for (const t of cubicDerivativeRoots(curve.p0.y, curve.c0.y, curve.c1.y, curve.p1.y)) {
    if (isInteriorT(t)) points.push(cubicBezierPoint(curve, t));
  }
  return aabbForPoints(points);
}

export function quadraticBezierSplit(curve: QuadraticBezier, t: number): readonly [QuadraticBezier, QuadraticBezier] {
  const u = clamp01(t);
  const p0c = vec2Lerp(curve.p0, curve.c, u);
  const cp1 = vec2Lerp(curve.c, curve.p1, u);
  const split = vec2Lerp(p0c, cp1, u);
  return [
    quadraticBezier(curve.p0, p0c, split),
    quadraticBezier(split, cp1, curve.p1),
  ];
}

export function cubicBezierSplit(curve: CubicBezier, t: number): readonly [CubicBezier, CubicBezier] {
  const u = clamp01(t);
  const p0c0 = vec2Lerp(curve.p0, curve.c0, u);
  const c0c1 = vec2Lerp(curve.c0, curve.c1, u);
  const c1p1 = vec2Lerp(curve.c1, curve.p1, u);
  const leftC1 = vec2Lerp(p0c0, c0c1, u);
  const rightC0 = vec2Lerp(c0c1, c1p1, u);
  const split = vec2Lerp(leftC1, rightC0, u);
  return [
    cubicBezier(curve.p0, p0c0, leftC1, split),
    cubicBezier(split, rightC0, c1p1, curve.p1),
  ];
}

export function quadraticBezierLength(curve: QuadraticBezier): number {
  return integrateDerivativeLength((t) => quadraticBezierTangent(curve, t));
}

export function cubicBezierLength(curve: CubicBezier): number {
  return integrateDerivativeLength((t) => cubicBezierTangent(curve, t));
}

export function quadraticBezierToPolyline(curve: QuadraticBezier, options: BezierPolylineOptions = {}): Vec2[] {
  return fixedPolyline((t) => quadraticBezierPoint(curve, t), options);
}

export function cubicBezierToPolyline(curve: CubicBezier, options: BezierPolylineOptions = {}): Vec2[] {
  return fixedPolyline((t) => cubicBezierPoint(curve, t), options);
}

export function adaptiveQuadraticBezierToPolyline(curve: QuadraticBezier, options: BezierAdaptiveOptions = {}): Vec2[] {
  const points: Vec2[] = [vec2Clone(curve.p0)];
  const { tolerance, maxDepth, includeStart, includeEnd } = normalizeAdaptiveOptions(options);
  flattenQuadratic(curve, tolerance, maxDepth, points);
  return filterPolylineEndpoints(points, includeStart, includeEnd);
}

export function adaptiveCubicBezierToPolyline(curve: CubicBezier, options: BezierAdaptiveOptions = {}): Vec2[] {
  const points: Vec2[] = [vec2Clone(curve.p0)];
  const { tolerance, maxDepth, includeStart, includeEnd } = normalizeAdaptiveOptions(options);
  flattenCubic(curve, tolerance, maxDepth, points);
  return filterPolylineEndpoints(points, includeStart, includeEnd);
}

function normalFromTangent(tangent: Vec2, fallback: Vec2): Vec2 {
  const lengthSq = vec2LengthSq(tangent);
  if (lengthSq === 0 || !Number.isFinite(lengthSq)) return vec2Clone(fallback);
  return vec2Perpendicular(vec2Normalize(tangent));
}

function quadraticDerivativeRoot(p0: number, c: number, p1: number): number | null {
  const denom = p0 - 2 * c + p1;
  if (Math.abs(denom) <= EPSILON) return null;
  return (p0 - c) / denom;
}

function cubicDerivativeRoots(p0: number, c0: number, c1: number, p1: number): number[] {
  const a = -p0 + 3 * c0 - 3 * c1 + p1;
  const b = 2 * (p0 - 2 * c0 + c1);
  const c = c0 - p0;

  if (Math.abs(a) <= EPSILON) {
    if (Math.abs(b) <= EPSILON) return [];
    return [-c / b];
  }

  const discriminant = b * b - 4 * a * c;
  if (discriminant < -EPSILON) return [];
  if (Math.abs(discriminant) <= EPSILON) return [-b / (2 * a)];

  const root = Math.sqrt(discriminant);
  return [(-b - root) / (2 * a), (-b + root) / (2 * a)];
}

function isInteriorT(t: number | null): t is number {
  return t !== null && t > 0 && t < 1 && Number.isFinite(t);
}

function aabbForPoints(points: readonly Vec2[]): AABB {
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

function integrateDerivativeLength(derivativeAt: (t: number) => Vec2): number {
  let total = 0;
  for (let i = 0; i < GAUSS_LEGENDRE_ABSCISSAE.length; i++) {
    const x = GAUSS_LEGENDRE_ABSCISSAE[i] ?? 0;
    const w = GAUSS_LEGENDRE_WEIGHTS[i] ?? 0;
    total += w * derivativeMagnitudeAt(derivativeAt, 0.5 - 0.5 * x);
    total += w * derivativeMagnitudeAt(derivativeAt, 0.5 + 0.5 * x);
  }
  return total * 0.5;
}

function derivativeMagnitudeAt(derivativeAt: (t: number) => Vec2, t: number): number {
  const derivative = derivativeAt(t);
  const length = vec2Length(derivative);
  return Number.isFinite(length) ? length : 0;
}

function fixedPolyline(pointAt: (t: number) => Vec2, options: BezierPolylineOptions): Vec2[] {
  const segments = sanitizeSegments(options.segments);
  const includeStart = options.includeStart ?? true;
  const includeEnd = options.includeEnd ?? true;
  const points: Vec2[] = [];
  for (let i = 0; i <= segments; i++) {
    if (i === 0 && !includeStart) continue;
    if (i === segments && !includeEnd) continue;
    points.push(pointAt(i / segments));
  }
  return points;
}

function sanitizeSegments(segments: number | undefined): number {
  if (segments === undefined || !Number.isFinite(segments)) return DEFAULT_POLYLINE_SEGMENTS;
  return Math.max(1, Math.round(segments));
}

function normalizeAdaptiveOptions(options: BezierAdaptiveOptions): {
  tolerance: number;
  maxDepth: number;
  includeStart: boolean;
  includeEnd: boolean;
} {
  const tolerance = options.tolerance === undefined || !Number.isFinite(options.tolerance)
    ? DEFAULT_ADAPTIVE_TOLERANCE
    : Math.max(0, options.tolerance);
  const maxDepth = options.maxDepth === undefined || !Number.isFinite(options.maxDepth)
    ? DEFAULT_ADAPTIVE_MAX_DEPTH
    : Math.max(0, Math.round(options.maxDepth));
  return {
    tolerance,
    maxDepth,
    includeStart: options.includeStart ?? true,
    includeEnd: options.includeEnd ?? true,
  };
}

function filterPolylineEndpoints(points: Vec2[], includeStart: boolean, includeEnd: boolean): Vec2[] {
  const start = includeStart ? 0 : 1;
  const end = includeEnd ? points.length : Math.max(start, points.length - 1);
  return points.slice(start, end);
}

function flattenQuadratic(curve: QuadraticBezier, tolerance: number, depth: number, out: Vec2[]): void {
  if (depth <= 0 || quadraticFlatness(curve) <= tolerance) {
    out.push(vec2Clone(curve.p1));
    return;
  }
  const [left, right] = quadraticBezierSplit(curve, 0.5);
  flattenQuadratic(left, tolerance, depth - 1, out);
  flattenQuadratic(right, tolerance, depth - 1, out);
}

function flattenCubic(curve: CubicBezier, tolerance: number, depth: number, out: Vec2[]): void {
  if (depth <= 0 || cubicFlatness(curve) <= tolerance) {
    out.push(vec2Clone(curve.p1));
    return;
  }
  const [left, right] = cubicBezierSplit(curve, 0.5);
  flattenCubic(left, tolerance, depth - 1, out);
  flattenCubic(right, tolerance, depth - 1, out);
}

function quadraticFlatness(curve: QuadraticBezier): number {
  return pointToChordDistance(curve.c, curve.p0, curve.p1);
}

function cubicFlatness(curve: CubicBezier): number {
  return Math.max(
    pointToChordDistance(curve.c0, curve.p0, curve.p1),
    pointToChordDistance(curve.c1, curve.p0, curve.p1),
  );
}

function pointToChordDistance(point: Vec2, a: Vec2, b: Vec2): number {
  const ab = vec2Sub(b, a);
  const denom = vec2Dot(ab, ab);
  if (denom <= EPSILON) return vec2Dist(point, a);
  const ap = vec2Sub(point, a);
  const projection = vec2Add(a, vec2Scale(ab, vec2Dot(ap, ab) / denom));
  return vec2Dist(point, projection);
}
