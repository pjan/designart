/* eslint-disable @typescript-eslint/no-non-null-assertion --
   Segment insertion loops guard paired edge arrays before indexed access. */
import { aabbForSegment, distPointToSegmentSqXY } from '$lib/geometry';
import type { AABB, Vec2 } from '$lib/geometry';
import type { RibbonChunk, RibbonEdgePoint, RibbonSpatialIndex } from './types.ts';

interface EdgeSegment {
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
}

export function buildRibbonSpatialIndex(
  chunks: readonly RibbonChunk[],
  options: { readonly cellSize?: number } = {},
): RibbonSpatialIndex {
  const index = new GridRibbonSpatialIndex(options.cellSize ?? 32);
  for (const chunk of chunks) index.insert(chunk);
  return index;
}

class GridRibbonSpatialIndex implements RibbonSpatialIndex {
  readonly #cellSize: number;
  readonly #cells = new Map<string, EdgeSegment[]>();

  constructor(cellSize: number) {
    this.#cellSize = Math.max(1e-6, cellSize);
  }

  insert(chunk: RibbonChunk): void {
    this.#insertEdge(chunk.geometry.leftEdge);
    this.#insertEdge(chunk.geometry.rightEdge);
  }

  isTooClose(point: Vec2, halfWidth: number, minSpacing: number): boolean {
    const radius = Math.max(0, halfWidth + minSpacing);
    const radiusSq = radius * radius;
    const seen = new Set<EdgeSegment>();
    for (const segment of this.#segmentsNear(point, radius)) {
      if (seen.has(segment)) continue;
      seen.add(segment);
      const dSq = distPointToSegmentSqXY(point.x, point.y, segment.x1, segment.y1, segment.x2, segment.y2);
      if (dSq <= radiusSq) return true;
    }
    return false;
  }

  #insertEdge(edge: readonly RibbonEdgePoint[]): void {
    for (let i = 0; i < edge.length - 1; i++) {
      const a = edge[i]!;
      const b = edge[i + 1]!;
      const segment = { x1: a.x, y1: a.y, x2: b.x, y2: b.y };
      this.#insertSegment(segment, aabbForSegment(a.x, a.y, b.x, b.y));
    }
  }

  #insertSegment(segment: EdgeSegment, bounds: AABB): void {
    const minCellX = this.#cell(bounds.minX);
    const maxCellX = this.#cell(bounds.maxX);
    const minCellY = this.#cell(bounds.minY);
    const maxCellY = this.#cell(bounds.maxY);
    for (let cy = minCellY; cy <= maxCellY; cy++) {
      for (let cx = minCellX; cx <= maxCellX; cx++) {
        const key = `${cx},${cy}`;
        const bucket = this.#cells.get(key);
        if (bucket) bucket.push(segment);
        else this.#cells.set(key, [segment]);
      }
    }
  }

  #segmentsNear(point: Vec2, radius: number): EdgeSegment[] {
    const minCellX = this.#cell(point.x - radius);
    const maxCellX = this.#cell(point.x + radius);
    const minCellY = this.#cell(point.y - radius);
    const maxCellY = this.#cell(point.y + radius);
    const out: EdgeSegment[] = [];
    for (let cy = minCellY; cy <= maxCellY; cy++) {
      for (let cx = minCellX; cx <= maxCellX; cx++) {
        const bucket = this.#cells.get(`${cx},${cy}`);
        if (bucket) out.push(...bucket);
      }
    }
    return out;
  }

  #cell(value: number): number {
    return Math.floor(value / this.#cellSize);
  }
}
