import type { Vec2 } from '$lib/geometry';
import type {
  BSplinePathOptions,
  CatmullRomSplineOptions,
  CubicSplineOptions,
  Polyline,
  RandomSplineSampleOptions,
} from './types.ts';
import { dist, lerpPoint } from './types.ts';

const DEFAULT_RESOLUTION = 32;

function indexed<T>(items: readonly T[], index: number, label: string): T {
  const item = items[index];
  if (!item) throw new Error(`${label} at index ${index} is missing`);
  return item;
}

function wrappedItem<T>(items: readonly T[], index: number, label: string): T {
  return indexed(items, ((index % items.length) + items.length) % items.length, label);
}

// --------------------------------------------------------------------------
// Catmull-Rom spline (centripetal by default, alpha=0.5)
// --------------------------------------------------------------------------

function catmullRomSegment(
  p0: Vec2, p1: Vec2, p2: Vec2, p3: Vec2,
  alpha: number, resolution: number,
): Vec2[] {
  const out: Vec2[] = [];

  // Compute knot intervals using alpha parameterization
  const dt0 = Math.pow(dist(p0, p1), alpha);
  const dt1 = Math.pow(dist(p1, p2), alpha);
  const dt2 = Math.pow(dist(p2, p3), alpha);

  // Guard against zero-length segments
  const eps = 1e-12;
  const t0 = 0;
  const t1 = t0 + Math.max(dt0, eps);
  const t2 = t1 + Math.max(dt1, eps);
  const t3 = t2 + Math.max(dt2, eps);

  for (let i = 0; i <= resolution; i++) {
    const t = t1 + (i / resolution) * (t2 - t1);

    // Barry-Goldman algorithm for Catmull-Rom
    const a1x = (t1 - t) / (t1 - t0) * p0.x + (t - t0) / (t1 - t0) * p1.x;
    const a1y = (t1 - t) / (t1 - t0) * p0.y + (t - t0) / (t1 - t0) * p1.y;
    const a2x = (t2 - t) / (t2 - t1) * p1.x + (t - t1) / (t2 - t1) * p2.x;
    const a2y = (t2 - t) / (t2 - t1) * p1.y + (t - t1) / (t2 - t1) * p2.y;
    const a3x = (t3 - t) / (t3 - t2) * p2.x + (t - t2) / (t3 - t2) * p3.x;
    const a3y = (t3 - t) / (t3 - t2) * p2.y + (t - t2) / (t3 - t2) * p3.y;

    const b1x = (t2 - t) / (t2 - t0) * a1x + (t - t0) / (t2 - t0) * a2x;
    const b1y = (t2 - t) / (t2 - t0) * a1y + (t - t0) / (t2 - t0) * a2y;
    const b2x = (t3 - t) / (t3 - t1) * a2x + (t - t1) / (t3 - t1) * a3x;
    const b2y = (t3 - t) / (t3 - t1) * a2y + (t - t1) / (t3 - t1) * a3y;

    const cx = (t2 - t) / (t2 - t1) * b1x + (t - t1) / (t2 - t1) * b2x;
    const cy = (t2 - t) / (t2 - t1) * b1y + (t - t1) / (t2 - t1) * b2y;

    out.push({ x: cx, y: cy });
  }
  return out;
}

export function catmullRomSpline(
  points: Polyline,
  options?: CatmullRomSplineOptions,
): Polyline {
  if (points.length === 0) return [];
  if (points.length === 1) {
    const point = indexed(points, 0, 'spline point');
    return [{ x: point.x, y: point.y }];
  }

  const closed = options?.closed ?? false;
  const minPoints = closed ? 2 : 4;
  if (points.length < minPoints) return points.map(p => ({ x: p.x, y: p.y }));

  const alpha = options?.alpha ?? 0.5;
  const resolution = options?.resolution ?? DEFAULT_RESOLUTION;
  const policy = options?.duplicatePointPolicy ?? 'drop';
  const result: Vec2[] = [];

  if (closed) {
    const n = points.length;
    for (let i = 0; i < n; i++) {
      const p0 = wrappedItem(points, i - 1, 'spline point');
      const p1 = indexed(points, i, 'spline point');
      const p2 = wrappedItem(points, i + 1, 'spline point');
      const p3 = wrappedItem(points, i + 2, 'spline point');
      const segment = catmullRomSegment(p0, p1, p2, p3, alpha, resolution);
      // Skip first point of subsequent segments to avoid duplicates
      const start = (i > 0 && policy === 'drop') ? 1 : 0;
      for (let j = start; j < segment.length; j++) {
        result.push(indexed(segment, j, 'spline segment point'));
      }
    }
    // Drop last point if it duplicates first (closure)
    if (policy === 'drop' && result.length > 1) {
      const first = indexed(result, 0, 'result point');
      const last = indexed(result, result.length - 1, 'result point');
      if (dist(first, last) < 1e-10) {
        result.pop();
      }
    }
  } else {
    // Open: use phantom endpoints by reflecting
    const n = points.length;
    for (let i = 0; i < n - 1; i++) {
      const first = indexed(points, 0, 'spline point');
      const second = indexed(points, 1, 'spline point');
      const last = indexed(points, n - 1, 'spline point');
      const penultimate = indexed(points, n - 2, 'spline point');
      const p0 = i === 0
        ? { x: 2 * first.x - second.x, y: 2 * first.y - second.y }
        : indexed(points, i - 1, 'spline point');
      const p1 = indexed(points, i, 'spline point');
      const p2 = indexed(points, i + 1, 'spline point');
      const p3 = i + 2 < n
        ? indexed(points, i + 2, 'spline point')
        : { x: 2 * last.x - penultimate.x, y: 2 * last.y - penultimate.y };

      const segment = catmullRomSegment(p0, p1, p2, p3, alpha, resolution);
      const start = (i > 0 && policy === 'drop') ? 1 : 0;
      const end = (i < n - 2) ? segment.length - 1 : segment.length;
      for (let j = start; j < end; j++) {
        result.push(indexed(segment, j, 'spline segment point'));
      }
    }
  }

  return result;
}

// --------------------------------------------------------------------------
// Natural cubic spline (tridiagonal system solve)
// --------------------------------------------------------------------------

function solveTridiagonal(
  a: number[], b: number[], c: number[], d: number[],
): number[] {
  const n = b.length;
  const c2 = new Array<number>(n);
  const d2 = new Array<number>(n);
  const x = new Array<number>(n);

  c2[0] = (c[0] ?? 0) / (b[0] ?? 1);
  d2[0] = (d[0] ?? 0) / (b[0] ?? 1);

  for (let i = 1; i < n; i++) {
    const m = (b[i] ?? 0) - (a[i] ?? 0) * (c2[i - 1] ?? 0);
    c2[i] = (c[i] ?? 0) / m;
    d2[i] = ((d[i] ?? 0) - (a[i] ?? 0) * (d2[i - 1] ?? 0)) / m;
  }

  x[n - 1] = d2[n - 1] ?? 0;
  for (let i = n - 2; i >= 0; i--) {
    x[i] = (d2[i] ?? 0) - (c2[i] ?? 0) * (x[i + 1] ?? 0);
  }

  return x;
}

export function cubicSpline(
  points: Polyline,
  options?: CubicSplineOptions,
): Polyline {
  if (points.length === 0) return [];
  if (points.length === 1) {
    const point = indexed(points, 0, 'spline point');
    return [{ x: point.x, y: point.y }];
  }
  if (points.length < 2) return points.map(p => ({ x: p.x, y: p.y }));

  const n = points.length;
  const resolution = options?.resolution ?? DEFAULT_RESOLUTION;
  const policy = options?.duplicatePointPolicy ?? 'drop';

  // Natural cubic spline: solve for second derivatives (M values)
  // M[0] = M[n-1] = 0 for natural boundary conditions
  // We solve for M[1..n-2]

  if (n === 2) {
    // Linear interpolation
    const result: Vec2[] = [];
    for (let i = 0; i <= resolution; i++) {
      const t = i / resolution;
      result.push(lerpPoint(indexed(points, 0, 'spline point'), indexed(points, 1, 'spline point'), t));
    }
    return result;
  }

  // Build tridiagonal system for x and y independently
  const h = new Array<number>(n - 1);
  for (let i = 0; i < n - 1; i++) {
    h[i] = 1; // uniform parameterization by index
  }

  const size = n - 2;
  const a = new Array<number>(size).fill(0);
  const b = new Array<number>(size).fill(0);
  const c = new Array<number>(size).fill(0);
  const dx = new Array<number>(size).fill(0);
  const dy = new Array<number>(size).fill(0);

  for (let i = 0; i < size; i++) {
    const hi = h[i] ?? 1;
    const hi1 = h[i + 1] ?? 1;
    const p0 = indexed(points, i, 'spline point');
    const p1 = indexed(points, i + 1, 'spline point');
    const p2 = indexed(points, i + 2, 'spline point');
    a[i] = hi;
    b[i] = 2 * (hi + hi1);
    c[i] = hi1;
    dx[i] = 6 * ((p2.x - p1.x) / hi1 - (p1.x - p0.x) / hi);
    dy[i] = 6 * ((p2.y - p1.y) / hi1 - (p1.y - p0.y) / hi);
  }

  const mx = solveTridiagonal(a, b, c, dx);
  const my = solveTridiagonal(a, b, c, dy);

  // Full M arrays with natural boundary conditions
  const Mx = [0, ...mx, 0];
  const My = [0, ...my, 0];

  const result: Vec2[] = [];

  for (let i = 0; i < n - 1; i++) {
    const hi = h[i] ?? 1;
    const segSteps = i < n - 2 ? resolution : resolution;
    const p0 = indexed(points, i, 'spline point');
    const p1 = indexed(points, i + 1, 'spline point');
    for (let j = 0; j <= segSteps; j++) {
      if (j === 0 && i > 0 && policy === 'drop') continue;
      const t = j / segSteps;
      const a1 = 1 - t;
      // Cubic spline formula using second derivatives
      const x = a1 * p0.x + t * p1.x
        + (hi * hi / 6) * ((a1 * a1 * a1 - a1) * (Mx[i] ?? 0) + (t * t * t - t) * (Mx[i + 1] ?? 0));
      const y = a1 * p0.y + t * p1.y
        + (hi * hi / 6) * ((a1 * a1 * a1 - a1) * (My[i] ?? 0) + (t * t * t - t) * (My[i + 1] ?? 0));
      result.push({ x, y });
    }
  }

  return result;
}

// --------------------------------------------------------------------------
// B-spline (de Boor's algorithm)
// --------------------------------------------------------------------------

function deBoor(
  degree: number, knots: readonly number[],
  controlPoints: Polyline, t: number,
): Vec2 {
  const n = controlPoints.length;
  // Find knot span: the interval [knots[k], knots[k+1]) containing t
  let k = degree;
  for (let i = degree; i < n; i++) {
    if (t >= (knots[i] ?? 0) && t <= (knots[i + 1] ?? 0)) {
      k = i;
      break;
    }
  }

  // de Boor recursion
  const d: Vec2[] = [];
  for (let j = 0; j <= degree; j++) {
    const idx = Math.min(k - degree + j, n - 1);
    const p = indexed(controlPoints, Math.max(0, idx), 'control point');
    d.push({ x: p.x, y: p.y });
  }

  for (let r = 1; r <= degree; r++) {
    for (let j = degree; j >= r; j--) {
      const left = knots[j + k - degree] ?? 0;
      const right = knots[j + 1 + k - r] ?? 0;
      const denom = right - left;
      if (Math.abs(denom) < 1e-12) continue;
      const alpha = (t - left) / denom;
      const previous = indexed(d, j - 1, 'de Boor point');
      const current = indexed(d, j, 'de Boor point');
      d[j] = {
        x: (1 - alpha) * previous.x + alpha * current.x,
        y: (1 - alpha) * previous.y + alpha * current.y,
      };
    }
  }

  return indexed(d, degree, 'de Boor point');
}

function uniformKnots(n: number, degree: number, closed: boolean): number[] {
  if (closed) {
    const total = n + degree + 1;
    return Array.from({ length: total }, (_, i) => i);
  }
  const total = n + degree + 1;
  const knots: number[] = [];
  for (let i = 0; i < total; i++) {
    if (i <= degree) knots.push(0);
    else if (i >= n) knots.push(n - degree);
    else knots.push(i - degree);
  }
  return knots;
}

export function bSplinePath(
  controlPoints: Polyline,
  options?: BSplinePathOptions,
): Polyline {
  const degree = options?.degree ?? 3;
  if (controlPoints.length === 0) return [];
  if (controlPoints.length === 1) {
    const point = indexed(controlPoints, 0, 'control point');
    return [{ x: point.x, y: point.y }];
  }
  if (controlPoints.length < degree + 1) return controlPoints.map(p => ({ x: p.x, y: p.y }));

  const resolution = options?.resolution ?? DEFAULT_RESOLUTION;
  const closed = options?.closed ?? false;

  let pts = controlPoints;
  if (closed) {
    // Wrap control points for closed B-spline
    const wrapped: Vec2[] = [...controlPoints];
    for (let i = 0; i < degree; i++) {
      wrapped.push(wrappedItem(controlPoints, i, 'control point'));
    }
    pts = wrapped;
  }

  const knots = uniformKnots(pts.length, degree, closed);
  const tMin = knots[degree] ?? 0;
  const tMax = knots[pts.length] ?? tMin;

  const totalSteps = closed
    ? resolution * controlPoints.length
    : resolution * (controlPoints.length - 1);

  const result: Vec2[] = [];
  for (let i = 0; i <= totalSteps; i++) {
    const t = tMin + (i / totalSteps) * (tMax - tMin);
    // Clamp to avoid floating point issues at boundary
    const tClamped = Math.min(t, tMax - 1e-10);
    result.push(deBoor(degree, knots, pts, tClamped));
  }

  return result;
}

// --------------------------------------------------------------------------
// Random B-spline sampling (sand-spline style)
// --------------------------------------------------------------------------

export function randomBSplineSamples(
  controlPoints: Polyline,
  options: RandomSplineSampleOptions,
): Polyline {
  const degree = options.degree ?? 3;
  if (controlPoints.length === 0) return [];
  if (controlPoints.length === 1) {
    const point = indexed(controlPoints, 0, 'control point');
    return [{ x: point.x, y: point.y }];
  }
  if (controlPoints.length < degree + 1) return controlPoints.map(p => ({ x: p.x, y: p.y }));

  const { count, rng, ordered } = options;
  const closed = options.closed ?? false;

  let pts = controlPoints;
  if (closed) {
    const wrapped: Vec2[] = [...controlPoints];
    for (let i = 0; i < degree; i++) {
      wrapped.push(wrappedItem(controlPoints, i, 'control point'));
    }
    pts = wrapped;
  }

  const knots = uniformKnots(pts.length, degree, closed);
  const tMin = knots[degree] ?? 0;
  const tMax = knots[pts.length] ?? tMin;

  // Generate random t values
  const tValues: number[] = [];
  for (let i = 0; i < count; i++) {
    tValues.push(rng.float(tMin, tMax - 1e-10));
  }

  if (ordered ?? false) {
    tValues.sort((a, b) => a - b);
  }

  return tValues.map(t => deBoor(degree, knots, pts, t));
}
