/* eslint-disable @typescript-eslint/no-non-null-assertion --
   Edge and segment loops guard lengths before indexed access. */
import { distPointToSegmentSqXY } from '$lib/geometry';
import type { Vec2 } from '$lib/geometry';
import type { RibbonChunk, RibbonEdgePoint } from './types.ts';

interface Segment {
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
  readonly curveKey: string;
}

export function deriveRibbonChunkAdjacency(
  chunks: readonly RibbonChunk[],
  options: {
    readonly searchRadius: number;
    readonly cellSize?: number;
    readonly sampleCount?: number;
  },
): readonly RibbonChunk[] {
  const searchRadius = Math.max(0, options.searchRadius);
  const sampleCount = Math.max(2, Math.floor(options.sampleCount ?? 8));
  const segments = buildSegments(chunks);

  return chunks.map(chunk => {
    const curveKey = curveKeyFor(chunk);
    const left = nearestDistance(sampleEdge(chunk.geometry.leftEdge, sampleCount), segments, curveKey, searchRadius);
    const right = nearestDistance(sampleEdge(chunk.geometry.rightEdge, sampleCount), segments, curveKey, searchRadius);
    return {
      ...chunk,
      adjacencyComputed: true,
      adjacency: {
        leftNeighborDistance: left,
        rightNeighborDistance: right,
      },
    };
  });
}

function buildSegments(chunks: readonly RibbonChunk[]): Segment[] {
  const segments: Segment[] = [];
  for (const chunk of chunks) {
    const curveKey = curveKeyFor(chunk);
    appendEdgeSegments(segments, chunk.geometry.leftEdge, curveKey);
    appendEdgeSegments(segments, chunk.geometry.rightEdge, curveKey);
  }
  return segments;
}

function appendEdgeSegments(
  out: Segment[],
  edge: readonly RibbonEdgePoint[],
  curveKey: string,
): void {
  for (let i = 0; i < edge.length - 1; i++) {
    const a = edge[i]!;
    const b = edge[i + 1]!;
    out.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, curveKey });
  }
}

function nearestDistance(
  samples: readonly Vec2[],
  segments: readonly Segment[],
  ownCurveKey: string,
  searchRadius: number,
): number | null {
  const searchSq = searchRadius * searchRadius;
  let bestSq = Infinity;
  for (const sample of samples) {
    for (const segment of segments) {
      if (segment.curveKey === ownCurveKey) continue;
      const dSq = distPointToSegmentSqXY(sample.x, sample.y, segment.x1, segment.y1, segment.x2, segment.y2);
      if (dSq <= searchSq && dSq < bestSq) bestSq = dSq;
    }
  }
  return Number.isFinite(bestSq) ? Math.sqrt(bestSq) : null;
}

function sampleEdge(edge: readonly RibbonEdgePoint[], count: number): Vec2[] {
  if (edge.length === 0) return [];
  if (edge.length === 1) return [{ x: edge[0]!.x, y: edge[0]!.y }];
  const samples: Vec2[] = [];
  const n = Math.min(count, edge.length);
  for (let i = 0; i < n; i++) {
    const index = Math.round((i / (n - 1)) * (edge.length - 1));
    const point = edge[index]!;
    samples.push({ x: point.x, y: point.y });
  }
  return samples;
}

function curveKeyFor(chunk: RibbonChunk): string {
  const separator = chunk.chunkId.indexOf(':');
  return separator >= 0 ? chunk.chunkId.slice(0, separator) : chunk.chunkId;
}
