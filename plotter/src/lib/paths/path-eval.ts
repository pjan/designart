import type { ArcLengthTable, PathFrame, PathSample, Polyline, SamplingOptions } from './types.ts';
import { clamp01, clonePoint, leftNormal, normalize } from './types.ts';
import { buildArcLengthTable } from './metrics.ts';

function indexed<T>(items: readonly T[], index: number, label: string): T {
  const item = items[index];
  if (!item) throw new Error(`${label} at index ${index} is missing`);
  return item;
}

function wrapped<T>(items: readonly T[], index: number, label: string): T {
  return indexed(items, ((index % items.length) + items.length) % items.length, label);
}

function isTable(value: ArcLengthTable | Polyline): value is ArcLengthTable {
  return !Array.isArray(value);
}

export function asArcLengthTable(
  tableOrPoints: ArcLengthTable | Polyline,
  options: SamplingOptions = {},
): ArcLengthTable {
  return isTable(tableOrPoints) ? tableOrPoints : buildArcLengthTable(tableOrPoints, options);
}

export function sampleAtDistance(
  tableOrPoints: ArcLengthTable | Polyline,
  distance: number,
  options: SamplingOptions = {},
): PathSample {
  const table = asArcLengthTable(tableOrPoints, options);
  const points = table.points;
  if (points.length === 0) {
    return { point: { x: 0, y: 0 }, distance: 0, t: 0, segmentIndex: -1, segmentT: 0 };
  }
  const first = indexed(points, 0, 'path point');
  if (points.length === 1 || table.totalLength <= 0 || table.segmentLengths.length === 0) {
    return { point: clonePoint(first), distance: 0, t: 0, segmentIndex: 0, segmentT: 0 };
  }

  const target = Math.max(0, Math.min(table.totalLength, distance));
  if (target >= table.totalLength) {
    const closed = table.segmentLengths.length === points.length;
    const lastIndex = closed ? points.length - 1 : points.length - 2;
    const b = wrapped(points, lastIndex + 1, 'path point');
    return {
      point: clonePoint(b),
      distance: table.totalLength,
      t: 1,
      segmentIndex: lastIndex,
      segmentT: 1,
    };
  }

  for (let i = 0; i < table.segmentLengths.length; i++) {
    const start = table.cumulative[i] ?? 0;
    const end = table.cumulative[i + 1] ?? start;
    if (target <= end || i === table.segmentLengths.length - 1) {
      const length = table.segmentLengths[i] ?? 0;
      const segmentT = length <= 0 ? 0 : (target - start) / length;
      const a = indexed(points, i, 'path point');
      const b = wrapped(points, i + 1, 'path point');
      return {
        point: {
          x: a.x + (b.x - a.x) * segmentT,
          y: a.y + (b.y - a.y) * segmentT,
        },
        distance: target,
        t: table.totalLength <= 0 ? 0 : target / table.totalLength,
        segmentIndex: i,
        segmentT,
      };
    }
  }

  const last = indexed(points, points.length - 1, 'path point');
  return {
    point: clonePoint(last),
    distance: target,
    t: 1,
    segmentIndex: points.length - 2,
    segmentT: 1,
  };
}

export function sampleAtT(
  tableOrPoints: ArcLengthTable | Polyline,
  t: number,
  options: SamplingOptions = {},
): PathSample {
  const table = asArcLengthTable(tableOrPoints, options);
  return sampleAtDistance(table, clamp01(t) * table.totalLength);
}

export function fallbackFrame(sample: PathSample): PathFrame {
  const tangent = { x: 1, y: 0 };
  return {
    ...sample,
    tangent,
    normal: leftNormal(normalize(tangent)),
    curvature: 0,
  };
}
