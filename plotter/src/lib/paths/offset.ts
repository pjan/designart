/* eslint-disable @typescript-eslint/no-non-null-assertion --
   fixedWidthEdges iterates over points.length, so points[i] is guaranteed. */
import type { FrameOptions, OffsetOptions, Polyline } from './types.ts';
import { assertPositiveFinite } from './types.ts';
import { buildArcLengthTable } from './metrics.ts';
import { computeNormals } from './frames.ts';

function normalizedT(cumulative: readonly number[], totalLength: number, index: number): number {
  return totalLength <= 0 ? 0 : (cumulative[index] ?? 0) / totalLength;
}

export function offsetPolyline(points: Polyline, options: OffsetOptions) {
  if (options.joinType && options.joinType !== 'miter') {
    throw new Error(`offsetPolyline only supports miter joins for now; received ${options.joinType}`);
  }
  const sign = options.side === 'right' ? -1 : 1;
  const normals = computeNormals(points, options);
  return points.map((point, index) => {
    const normal = normals[index] ?? { x: 0, y: 1 };
    return {
      x: point.x + normal.x * options.distance * sign,
      y: point.y + normal.y * options.distance * sign,
    };
  });
}

export function fixedWidthEdges(
  points: Polyline,
  halfWidth: number,
  options: FrameOptions & {
    readonly offsetFn?: (point: { x: number; y: number }, index: number, t: number) => number;
  } = {},
) {
  assertPositiveFinite(Math.max(halfWidth, Number.EPSILON), 'halfWidth');
  const table = buildArcLengthTable(points, options);
  const normals = computeNormals(points, options);
  const leftEdge = [];
  const rightEdge = [];
  for (let i = 0; i < points.length; i++) {
    const point = points[i]!;
    const normal = normals[i] ?? { x: 0, y: 1 };
    const t = normalizedT(table.cumulative, table.totalLength, i);
    const width = halfWidth + (options.offsetFn?.(point, i, t) ?? 0);
    leftEdge.push({ x: point.x + normal.x * width, y: point.y + normal.y * width });
    rightEdge.push({ x: point.x - normal.x * width, y: point.y - normal.y * width });
  }
  return { leftEdge, rightEdge };
}
