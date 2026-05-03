import type { Vec2Like } from '$lib/geometry';

function assertPositiveFinite(value: number, name: string): void {
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`${name} must be a positive finite number`);
  }
}

function cellKey(x: number, y: number): string {
  return `${x},${y}`;
}

export interface PointProximityIndex {
  hasNearPoint(x: number, y: number, radius: number): boolean;
}

export class PointProximityHash implements PointProximityIndex {
  readonly cellSize: number;

  private readonly cells = new Map<string, Vec2Like[]>();
  private readonly scratch: Vec2Like[] = [];

  constructor(cellSize: number, _domainW?: number, _domainH?: number) {
    assertPositiveFinite(cellSize, 'cellSize');
    this.cellSize = cellSize;
  }

  insertPoint(point: Vec2Like): void {
    const key = cellKey(this.cellCoord(point.x), this.cellCoord(point.y));
    const bucket = this.cells.get(key);
    if (bucket) bucket.push(point);
    else this.cells.set(key, [point]);
  }

  insertPoints(points: readonly Vec2Like[]): void {
    for (const point of points) this.insertPoint(point);
  }

  hasNearPoint(x: number, y: number, radius: number): boolean {
    if (!Number.isFinite(radius) || radius <= 0) return false;
    const radiusSq = radius * radius;
    this.queryCandidatesInto(x, y, radius, this.scratch);
    for (const point of this.scratch) {
      const dx = point.x - x;
      const dy = point.y - y;
      if (dx * dx + dy * dy <= radiusSq + Number.EPSILON) return true;
    }
    return false;
  }

  queryPoints(cx: number, cy: number, radius: number): Vec2Like[] {
    if (!Number.isFinite(radius) || radius < 0) return [];
    const radiusSq = radius * radius;
    const candidates: Vec2Like[] = [];
    this.queryCandidatesInto(cx, cy, radius, candidates);
    return candidates.filter((point) => {
      const dx = point.x - cx;
      const dy = point.y - cy;
      return dx * dx + dy * dy <= radiusSq + Number.EPSILON;
    });
  }

  clear(): void {
    this.cells.clear();
  }

  private queryCandidatesInto(cx: number, cy: number, radius: number, out: Vec2Like[]): void {
    out.length = 0;
    const seen = new Set<Vec2Like>();
    const minCellX = this.cellCoord(cx - radius);
    const maxCellX = this.cellCoord(cx + radius);
    const minCellY = this.cellCoord(cy - radius);
    const maxCellY = this.cellCoord(cy + radius);
    for (let cellY = minCellY; cellY <= maxCellY; cellY++) {
      for (let cellX = minCellX; cellX <= maxCellX; cellX++) {
        const bucket = this.cells.get(cellKey(cellX, cellY));
        if (!bucket) continue;
        for (const point of bucket) {
          if (seen.has(point)) continue;
          seen.add(point);
          out.push(point);
        }
      }
    }
  }

  private cellCoord(value: number): number {
    return Math.floor(value / this.cellSize);
  }
}

