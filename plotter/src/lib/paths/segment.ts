/* eslint-disable @typescript-eslint/no-non-null-assertion --
   Recursive simplification and segment loops guard path lengths before access. */
import type { DashPattern, NormalizedPathRange, PathRange, Polyline, SamplingOptions, SimplifyOptions } from './types.ts';
import { assertNonNegativeFinite, clonePoint, dist } from './types.ts';
import { buildArcLengthTable } from './metrics.ts';
import { pointAtDistance, sampleAtDistance } from './sample.ts';

function sortedRange(start: number, end: number, total: number): PathRange {
  const a = Math.max(0, Math.min(total, start));
  const b = Math.max(0, Math.min(total, end));
  return { startDistance: Math.min(a, b), endDistance: Math.max(a, b) };
}

function pushUnique(points: { x: number; y: number }[], point: { x: number; y: number }): void {
  const last = points[points.length - 1];
  if (last && dist(last, point) <= 1e-9) return;
  points.push(point);
}

export function sliceByDistance(points: Polyline, range: PathRange, options: SamplingOptions = {}) {
  const table = buildArcLengthTable(points, options);
  if (points.length === 0) return [];
  const { startDistance, endDistance } = sortedRange(range.startDistance, range.endDistance, table.totalLength);
  if (endDistance < startDistance) return [];
  const out: { x: number; y: number }[] = [];
  pushUnique(out, pointAtDistance(table, startDistance));
  for (let i = 1; i < points.length - 1; i++) {
    const distance = table.cumulative[i] ?? 0;
    if (distance > startDistance && distance < endDistance) pushUnique(out, clonePoint(points[i]!));
  }
  pushUnique(out, pointAtDistance(table, endDistance));
  return out;
}

export function sliceByT(points: Polyline, range: NormalizedPathRange, options: SamplingOptions = {}) {
  const table = buildArcLengthTable(points, options);
  return sliceByDistance(points, {
    startDistance: range.startT * table.totalLength,
    endDistance: range.endT * table.totalLength,
  }, options);
}

export function splitAtDistances(points: Polyline, distances: readonly number[], options: SamplingOptions = {}) {
  const table = buildArcLengthTable(points, options);
  const cuts = [...distances]
    .filter((value) => Number.isFinite(value))
    .map((value) => Math.max(0, Math.min(table.totalLength, value)))
    .sort((a, b) => a - b);
  const ranges: PathRange[] = [];
  let startDistance = 0;
  for (const cut of cuts) {
    if (cut > startDistance) ranges.push({ startDistance, endDistance: cut });
    startDistance = cut;
  }
  if (startDistance < table.totalLength) ranges.push({ startDistance, endDistance: table.totalLength });
  return ranges.map((range) => sliceByDistance(points, range, options));
}

function normalizePhase(phase: number, period: number): number {
  return ((phase % period) + period) % period;
}

export function dashRanges(totalLength: number, pattern: DashPattern): PathRange[] {
  assertNonNegativeFinite(pattern.on, 'on');
  assertNonNegativeFinite(pattern.off, 'off');
  if (pattern.on <= 0 && pattern.off <= 0) throw new Error('dash pattern requires on or off to be positive');
  if (!Number.isFinite(totalLength) || totalLength <= 0 || pattern.on <= 0) return [];
  const period = pattern.on + pattern.off;
  const phase = normalizePhase(pattern.phase ?? 0, period);
  const ranges: PathRange[] = [];
  let cursor = -phase;
  while (cursor < totalLength) {
    const start = Math.max(0, cursor);
    const end = Math.min(totalLength, cursor + pattern.on);
    if (end > start) ranges.push({ startDistance: start, endDistance: end });
    cursor += period;
  }
  return ranges;
}

export function dashedPolyline(points: Polyline, pattern: DashPattern, options: SamplingOptions = {}) {
  const table = buildArcLengthTable(points, options);
  return dashRanges(table.totalLength, pattern).map((range) => sliceByDistance(points, range, options));
}

function perpendicularDistance(point: { x: number; y: number }, a: { x: number; y: number }, b: { x: number; y: number }): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq <= 0) return dist(point, a);
  const t = Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / lenSq));
  return dist(point, { x: a.x + dx * t, y: a.y + dy * t });
}

function rdp(points: Polyline, tolerance: number): { x: number; y: number }[] {
  if (points.length <= 2) return points.map(clonePoint);
  let bestDistance = -Infinity;
  let bestIndex = -1;
  const first = points[0]!;
  const last = points[points.length - 1]!;
  for (let i = 1; i < points.length - 1; i++) {
    const distance = perpendicularDistance(points[i]!, first, last);
    if (distance > bestDistance) {
      bestDistance = distance;
      bestIndex = i;
    }
  }
  if (bestDistance <= tolerance || bestIndex < 0) return [clonePoint(first), clonePoint(last)];
  return [
    ...rdp(points.slice(0, bestIndex + 1), tolerance).slice(0, -1),
    ...rdp(points.slice(bestIndex), tolerance),
  ];
}

function triangleArea(a: { x: number; y: number }, b: { x: number; y: number }, c: { x: number; y: number }): number {
  return Math.abs((a.x * (b.y - c.y) + b.x * (c.y - a.y) + c.x * (a.y - b.y)) / 2);
}

function visvalingam(points: Polyline, tolerance: number): { x: number; y: number }[] {
  if (points.length <= 2) return points.map(clonePoint);
  const kept = points.map(clonePoint);
  while (kept.length > 2) {
    let minArea = Infinity;
    let minIndex = -1;
    for (let i = 1; i < kept.length - 1; i++) {
      const area = triangleArea(kept[i - 1]!, kept[i]!, kept[i + 1]!);
      if (area < minArea) {
        minArea = area;
        minIndex = i;
      }
    }
    if (minArea > tolerance || minIndex < 0) break;
    kept.splice(minIndex, 1);
  }
  return kept;
}

export function simplifyPolyline(points: Polyline, options: SimplifyOptions) {
  assertNonNegativeFinite(options.tolerance, 'tolerance');
  return (options.algorithm ?? 'rdp') === 'visvalingam'
    ? visvalingam(points, options.tolerance)
    : rdp(points, options.tolerance);
}

export function sampleContainedVertexDistances(points: Polyline, range: PathRange, options: SamplingOptions = {}) {
  const table = buildArcLengthTable(points, options);
  return points
    .map((_, index) => table.cumulative[index] ?? 0)
    .filter((distance) => distance > range.startDistance && distance < range.endDistance)
    .map((distance) => sampleAtDistance(table, distance));
}
