/* eslint-disable @typescript-eslint/no-non-null-assertion --
   Range clamping guarantees sliced arrays contain the indexed values used below. */
import { aabbForPolygon } from '$lib/geometry';
import type { Vec2 } from '$lib/geometry';
import { meanTangent, polylineLength } from '$lib/paths';
import type { SegmentRange } from './segment-ranges.ts';
import type { RibbonChunk, RibbonGeometry, RibbonPolygon } from './types.ts';

export function buildRibbonChunks(
  ribbon: RibbonGeometry,
  ranges: readonly SegmentRange[],
  options: {
    readonly curveId?: string | number;
    readonly mode?: 'solid' | 'dots';
  } = {},
): readonly RibbonChunk[] {
  const chunks: RibbonChunk[] = [];
  const last = ribbon.spine.length - 1;
  if (last < 1) return chunks;
  const curveId = options.curveId ?? 'ribbon';

  for (let i = 0; i < ranges.length; i++) {
    const range = normalizeRange(ranges[i]!, last);
    if (!range || range.endIdx <= range.startIdx) continue;

    const start = range.startIdx;
    const end = range.endIdx;
    const spine = ribbon.spine.slice(start, end + 1);
    const leftEdge = ribbon.leftEdge.slice(start, end + 1);
    const rightEdge = ribbon.rightEdge.slice(start, end + 1);
    const points: Vec2[] = [...leftEdge, ...[...rightEdge].reverse()];
    const bounds = aabbForPolygon({ type: 'polygon', points });
    const geometry: RibbonPolygon = { points, leftEdge, rightEdge, bounds };
    const tangentStart = ribbon.frames[start]?.tangent ?? { x: 1, y: 0 };
    const tangentEnd = ribbon.frames[end]?.tangent ?? tangentStart;

    chunks.push({
      chunkId: `${curveId}:${i}`,
      range,
      spine,
      geometry,
      bounds,
      centroid: centroid(points),
      tangentStart,
      tangentEnd,
      meanTangent: meanTangent(spine),
      length: polylineLength(spine),
      adjacencyComputed: false,
    });
  }

  return chunks;
}

function normalizeRange(range: SegmentRange, lastIndex: number): SegmentRange | null {
  const startIdx = Math.max(0, Math.min(lastIndex, Math.floor(range.startIdx)));
  const endIdx = Math.max(0, Math.min(lastIndex, Math.floor(range.endIdx)));
  if (endIdx < startIdx) return null;
  return { ...range, startIdx, endIdx };
}

function centroid(points: readonly Vec2[]): Vec2 {
  if (points.length === 0) return { x: 0, y: 0 };
  let x = 0;
  let y = 0;
  for (const p of points) {
    x += p.x;
    y += p.y;
  }
  return { x: x / points.length, y: y / points.length };
}
