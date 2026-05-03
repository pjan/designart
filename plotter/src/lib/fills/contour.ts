import type { Vec2 } from '$lib/geometry';
import { aabbToRect } from '$lib/geometry';
import { rasterizeScalarField, type RasterScalarFieldData } from '$lib/scalarfield';
import type { ContourFillOptions, FillResult } from './types.ts';
import { clipPolylineToFillRegion, fillRegionBounds } from './region.ts';
import { fillLineResult } from './result.ts';

export type MarchingSquaresSegment = readonly [Vec2, Vec2];

export function marchingSquaresSegments(raster: RasterScalarFieldData, level: number): MarchingSquaresSegment[] {
  const out: MarchingSquaresSegment[] = [];
  const { width, height, values, domain } = raster;
  if (width < 2 || height < 2) return out;

  const toWorld = (col: number, row: number): Vec2 => ({
    x: domain.x + (col / (width - 1)) * domain.width,
    y: domain.y + (row / (height - 1)) * domain.height,
  });

  for (let row = 0; row < height - 1; row++) {
    for (let col = 0; col < width - 1; col++) {
      const v0 = values[col + row * width] ?? 0;
      const v1 = values[col + 1 + row * width] ?? 0;
      const v2 = values[col + 1 + (row + 1) * width] ?? 0;
      const v3 = values[col + (row + 1) * width] ?? 0;
      const p0 = toWorld(col, row);
      const p1 = toWorld(col + 1, row);
      const p2 = toWorld(col + 1, row + 1);
      const p3 = toWorld(col, row + 1);
      const top = crossing(p0, p1, v0, v1, level);
      const right = crossing(p1, p2, v1, v2, level);
      const bottom = crossing(p2, p3, v2, v3, level);
      const left = crossing(p3, p0, v3, v0, level);
      const caseIndex = (v0 >= level ? 1 : 0) |
        (v1 >= level ? 2 : 0) |
        (v2 >= level ? 4 : 0) |
        (v3 >= level ? 8 : 0);

      if (caseIndex === 5 && top && right && bottom && left) {
        out.push([top, right], [bottom, left]);
        continue;
      }
      if (caseIndex === 10 && top && right && bottom && left) {
        out.push([top, left], [right, bottom]);
        continue;
      }

      const points = [top, right, bottom, left].filter(isPoint);
      if (points.length === 2) {
        const [a, b] = points;
        if (a && b) out.push([a, b]);
      } else if (points.length === 4) {
        const [a, b, c, d] = points;
        if (a && b && c && d) out.push([a, b], [c, d]);
      }
    }
  }

  return out;
}

export function generateContourFill(options: ContourFillOptions): FillResult {
  if (options.levels.length === 0) return fillLineResult([]);
  if (!Number.isFinite(options.cellSize) || options.cellSize <= 0) throw new Error('cellSize must be a positive finite number');
  const bounds = fillRegionBounds(options.region);
  const rect = aabbToRect(bounds);
  const width = Math.max(2, Math.floor(rect.width / options.cellSize) + 1);
  const height = Math.max(2, Math.floor(rect.height / options.cellSize) + 1);
  const raster = rasterizeScalarField(options.field, rect, width, height);
  const lines = options.levels.flatMap((level) => {
    const stitched = stitchSegments(marchingSquaresSegments(raster, level));
    return stitched.flatMap((points) => clipPolylineToFillRegion(points, options.region, {
      step: options.spacing ?? 1,
      minSegmentLength: options.minSegmentLength,
      minSegmentLengthFraction: options.minSegmentLengthFraction,
      shortenBy: options.shortenBy,
      role: 'contour',
    }));
  });
  return fillLineResult(lines, { generated: lines.length, fragments: lines.length });
}

function stitchSegments(segments: readonly MarchingSquaresSegment[]): Vec2[][] {
  const remaining = segments.map((segment) => [{ ...segment[0] }, { ...segment[1] }] satisfies [Vec2, Vec2]);
  const polylines: Vec2[][] = [];

  while (remaining.length > 0) {
    const seed = remaining.shift();
    if (!seed) break;
    const line = [...seed];
    let extended = true;
    while (extended) {
      extended = false;
      for (let i = remaining.length - 1; i >= 0; i--) {
        const segment = remaining[i];
        if (!segment) continue;
        const first = line[0];
        const last = line[line.length - 1];
        if (!first || !last) continue;
        if (samePoint(last, segment[0])) {
          line.push(segment[1]);
          remaining.splice(i, 1);
          extended = true;
        } else if (samePoint(last, segment[1])) {
          line.push(segment[0]);
          remaining.splice(i, 1);
          extended = true;
        } else if (samePoint(first, segment[1])) {
          line.unshift(segment[0]);
          remaining.splice(i, 1);
          extended = true;
        } else if (samePoint(first, segment[0])) {
          line.unshift(segment[1]);
          remaining.splice(i, 1);
          extended = true;
        }
      }
    }
    polylines.push(line);
  }

  return polylines;
}

function crossing(a: Vec2, b: Vec2, va: number, vb: number, level: number): Vec2 | null {
  const aInside = va >= level;
  const bInside = vb >= level;
  if (aInside === bInside || va === vb) return null;
  const t = (level - va) / (vb - va);
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

function isPoint(point: Vec2 | null): point is Vec2 {
  return point !== null;
}

function samePoint(a: Vec2, b: Vec2): boolean {
  return Math.abs(a.x - b.x) <= 1e-6 && Math.abs(a.y - b.y) <= 1e-6;
}
