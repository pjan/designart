import type { ArcLengthTable, FrameOptions, PathFrame, PathSample, Polyline, SamplingOptions } from './types.ts';
import { dist, leftNormal, normalize } from './types.ts';
import { buildArcLengthTable } from './metrics.ts';
import { asArcLengthTable, sampleAtDistance } from './path-eval.ts';

function indexed<T>(items: readonly T[], index: number, label: string): T {
  const item = items[index];
  if (!item) throw new Error(`${label} at index ${index} is missing`);
  return item;
}

function fallback(options?: FrameOptions) {
  return options?.fallbackTangent ?? { x: 1, y: 0 };
}

function tangentBetween(a: { x: number; y: number }, b: { x: number; y: number }, options?: FrameOptions) {
  return normalize({ x: b.x - a.x, y: b.y - a.y }, fallback(options));
}

export function computeTangents(points: Polyline, options: FrameOptions = {}): { x: number; y: number }[] {
  if (points.length < 2) return points.map(() => normalize(fallback(options)));
  return points.map((_, index) => {
    if (index === 0) return tangentBetween(indexed(points, 0, 'path point'), indexed(points, 1, 'path point'), options);
    if (index === points.length - 1) return tangentBetween(indexed(points, index - 1, 'path point'), indexed(points, index, 'path point'), options);
    return tangentBetween(indexed(points, index - 1, 'path point'), indexed(points, index + 1, 'path point'), options);
  });
}

export function computeNormals(points: Polyline, options: FrameOptions = {}): { x: number; y: number }[] {
  if (points.length < 2) return points.map(() => leftNormal(normalize(fallback(options))));
  const miterLimitDot = options.miterLimitDot ?? 0.5;
  const normals: { x: number; y: number }[] = [];
  for (let i = 0; i < points.length; i++) {
    let normal;
    if (i === 0) {
      normal = leftNormal(tangentBetween(indexed(points, 0, 'path point'), indexed(points, 1, 'path point'), options));
    } else if (i === points.length - 1) {
      normal = leftNormal(tangentBetween(indexed(points, i - 1, 'path point'), indexed(points, i, 'path point'), options));
    } else {
      const prevNormal = leftNormal(tangentBetween(indexed(points, i - 1, 'path point'), indexed(points, i, 'path point'), options));
      const nextNormal = leftNormal(tangentBetween(indexed(points, i, 'path point'), indexed(points, i + 1, 'path point'), options));
      normal = normalize({ x: prevNormal.x + nextNormal.x, y: prevNormal.y + nextNormal.y }, prevNormal);
      if (prevNormal.x * normal.x + prevNormal.y * normal.y < miterLimitDot) normal = prevNormal;
    }
    normals.push(normal);
  }
  return normals;
}

function signedAngle(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return Math.atan2(a.x * b.y - a.y * b.x, a.x * b.x + a.y * b.y);
}

export function computeCurvatures(points: Polyline, options: FrameOptions = {}): number[] {
  if (points.length === 0) return [];
  if (points.length < 3) return points.map(() => 0);
  const curvatures = new Array<number>(points.length).fill(0);
  for (let i = 1; i < points.length - 1; i++) {
    const prev = indexed(points, i - 1, 'path point');
    const cur = indexed(points, i, 'path point');
    const next = indexed(points, i + 1, 'path point');
    const t0 = tangentBetween(prev, cur, options);
    const t1 = tangentBetween(cur, next, options);
    const localLength = (dist(prev, cur) + dist(cur, next)) / 2;
    curvatures[i] = localLength <= 0 ? 0 : signedAngle(t0, t1) / localLength;
  }
  return curvatures;
}

function tangentForSample(table: ArcLengthTable, sample: PathSample, options?: FrameOptions) {
  const points = table.points;
  if (points.length < 2 || sample.segmentIndex < 0) return normalize(fallback(options));
  const a = points[sample.segmentIndex];
  const b = points[(sample.segmentIndex + 1) % points.length];
  if (!a || !b) return normalize(fallback(options));
  return tangentBetween(a, b, options);
}

function curvatureForSample(table: ArcLengthTable, sample: PathSample, options?: FrameOptions): number {
  const curvatures = computeCurvatures(table.points, options);
  if (sample.segmentIndex < 0) return 0;
  const a = curvatures[sample.segmentIndex] ?? 0;
  const b = curvatures[(sample.segmentIndex + 1) % curvatures.length] ?? a;
  return a + (b - a) * sample.segmentT;
}

export function tangentAtDistance(
  tableOrPoints: ArcLengthTable | Polyline,
  distance: number,
  options: FrameOptions = {},
) {
  const table = asArcLengthTable(tableOrPoints, options);
  return tangentForSample(table, sampleAtDistance(table, distance), options);
}

export function normalAtDistance(
  tableOrPoints: ArcLengthTable | Polyline,
  distance: number,
  options: FrameOptions = {},
) {
  return leftNormal(tangentAtDistance(tableOrPoints, distance, options));
}

export function frameAtDistance(
  tableOrPoints: ArcLengthTable | Polyline,
  distance: number,
  options: FrameOptions = {},
): PathFrame {
  const table = asArcLengthTable(tableOrPoints, options);
  const sample = sampleAtDistance(table, distance);
  const tangent = tangentForSample(table, sample, options);
  return {
    ...sample,
    tangent,
    normal: leftNormal(tangent),
    curvature: curvatureForSample(table, sample, options),
  };
}

export function meanTangent(points: Polyline, options: SamplingOptions = {}) {
  const table = buildArcLengthTable(points, options);
  if (table.segmentLengths.length === 0) return { x: 1, y: 0 };
  let x = 0;
  let y = 0;
  for (let i = 0; i < table.segmentLengths.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    const length = table.segmentLengths[i] ?? 0;
    if (!a || !b || length <= 0) continue;
    const tangent = tangentBetween(a, b);
    x += tangent.x * length;
    y += tangent.y * length;
  }
  return normalize({ x, y });
}

export function inflectionPoints(points: Polyline, options: FrameOptions = {}): PathSample[] {
  const curvatures = computeCurvatures(points, options);
  const table = buildArcLengthTable(points, options);
  const samples: PathSample[] = [];
  for (let i = 1; i < curvatures.length; i++) {
    const a = curvatures[i - 1] ?? 0;
    const b = curvatures[i] ?? 0;
    if (a === 0 || b === 0 || Math.sign(a) === Math.sign(b)) continue;
    const denom = Math.abs(a) + Math.abs(b);
    const localT = denom <= 0 ? 0.5 : Math.abs(a) / denom;
    const start = table.cumulative[Math.max(0, i - 1)] ?? 0;
    const end = table.cumulative[i] ?? start;
    samples.push(sampleAtDistance(table, start + (end - start) * localT));
  }
  return samples;
}

export function detectCorners(
  points: Polyline,
  thresholdRadians: number,
  options: FrameOptions = {},
): PathSample[] {
  if (points.length < 3) return [];
  const table = buildArcLengthTable(points, options);
  const samples: PathSample[] = [];
  for (let i = 1; i < points.length - 1; i++) {
    const t0 = tangentBetween(indexed(points, i - 1, 'path point'), indexed(points, i, 'path point'), options);
    const t1 = tangentBetween(indexed(points, i, 'path point'), indexed(points, i + 1, 'path point'), options);
    if (Math.abs(signedAngle(t0, t1)) >= thresholdRadians) {
      samples.push(sampleAtDistance(table, table.cumulative[i] ?? 0));
    }
  }
  return samples;
}
