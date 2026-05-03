import type { AABB } from '$lib/geometry';

function assertPositiveFinite(value: number, name: string): void {
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`${name} must be a positive finite number`);
  }
}

function cellKey(cx: number, cy: number): string {
  return `${cx},${cy}`;
}

export class SpatialHash<T> {
  readonly cellSize: number;
  readonly domainW: number;
  readonly domainH: number;

  private readonly cells = new Map<string, T[]>();

  constructor(cellSize: number, domainW: number, domainH: number) {
    assertPositiveFinite(cellSize, 'cellSize');
    this.cellSize = cellSize;
    this.domainW = domainW;
    this.domainH = domainH;
  }

  insert(item: T, bbox: AABB): void {
    const minX = Math.min(bbox.minX, bbox.maxX);
    const maxX = Math.max(bbox.minX, bbox.maxX);
    const minY = Math.min(bbox.minY, bbox.maxY);
    const maxY = Math.max(bbox.minY, bbox.maxY);
    const minCellX = this.cellCoord(minX);
    const maxCellX = this.cellCoord(maxX);
    const minCellY = this.cellCoord(minY);
    const maxCellY = this.cellCoord(maxY);

    for (let cy = minCellY; cy <= maxCellY; cy++) {
      for (let cx = minCellX; cx <= maxCellX; cx++) {
        const key = cellKey(cx, cy);
        const bucket = this.cells.get(key);
        if (bucket) {
          bucket.push(item);
        } else {
          this.cells.set(key, [item]);
        }
      }
    }
  }

  insertPoint(item: T, x: number, y: number): void {
    this.insert(item, { minX: x, minY: y, maxX: x, maxY: y });
  }

  /** Return items in cells touched by the query circle. Results are candidates, not exact overlaps. */
  queryCandidates(cx: number, cy: number, radius: number): T[] {
    const out: T[] = [];
    this.queryCandidatesInto(cx, cy, radius, out);
    return out;
  }

  /** Fill `out` with cell candidates touched by the query circle. This is not exact bbox filtering. */
  queryCandidatesInto(cx: number, cy: number, radius: number, out: T[]): void {
    out.length = 0;
    if (!Number.isFinite(radius) || radius < 0) return;
    const seen = new Set<T>();
    const minCellX = this.cellCoord(cx - radius);
    const maxCellX = this.cellCoord(cx + radius);
    const minCellY = this.cellCoord(cy - radius);
    const maxCellY = this.cellCoord(cy + radius);

    for (let cellY = minCellY; cellY <= maxCellY; cellY++) {
      for (let cellX = minCellX; cellX <= maxCellX; cellX++) {
        const bucket = this.cells.get(cellKey(cellX, cellY));
        if (!bucket) continue;
        for (const item of bucket) {
          if (seen.has(item)) continue;
          seen.add(item);
          out.push(item);
        }
      }
    }
  }

  /** True when any indexed item exists in a touched cell; this is a candidate test, not exact overlap. */
  hasCandidate(cx: number, cy: number, radius: number): boolean {
    if (!Number.isFinite(radius) || radius < 0) return false;
    const minCellX = this.cellCoord(cx - radius);
    const maxCellX = this.cellCoord(cx + radius);
    const minCellY = this.cellCoord(cy - radius);
    const maxCellY = this.cellCoord(cy + radius);

    for (let cellY = minCellY; cellY <= maxCellY; cellY++) {
      for (let cellX = minCellX; cellX <= maxCellX; cellX++) {
        if ((this.cells.get(cellKey(cellX, cellY))?.length ?? 0) > 0) return true;
      }
    }
    return false;
  }

  clear(): void {
    this.cells.clear();
  }

  private cellCoord(value: number): number {
    return Math.floor(value / this.cellSize);
  }
}
