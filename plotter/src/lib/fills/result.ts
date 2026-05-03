import type {
  FillPoint,
  FillPolyline,
  FillResult,
  FillStats,
  FillTilePlacement,
} from './types.ts';
import type { MaterialMark } from '$lib/materials';

const EMPTY_STATS: FillStats = {
  generated: 0,
  accepted: 0,
  rejected: 0,
  clipped: 0,
  fragments: 0,
};

export function emptyFillResult(): FillResult {
  return {
    lines: [],
    points: [],
    marks: [],
    tiles: [],
    stats: { ...EMPTY_STATS },
  };
}

export function fillLineResult(lines: readonly FillPolyline[], stats: Partial<FillStats> = {}): FillResult {
  const count = lines.length;
  return {
    lines: lines.map((line) => ({ ...line, points: line.points.map((point) => ({ ...point })) })),
    points: [],
    marks: [],
    tiles: [],
    stats: { generated: count, accepted: count, rejected: 0, clipped: 0, fragments: count, ...stats },
  };
}

export function fillPointResult(points: readonly FillPoint[], stats: Partial<FillStats> = {}): FillResult {
  const count = points.length;
  return {
    lines: [],
    points: points.map((point) => ({ ...point, point: { ...point.point } })),
    marks: [],
    tiles: [],
    stats: { generated: count, accepted: count, rejected: 0, clipped: 0, fragments: 0, ...stats },
  };
}

export function fillTileResult(tiles: readonly FillTilePlacement[], stats: Partial<FillStats> = {}): FillResult {
  const count = tiles.length;
  return {
    lines: [],
    points: [],
    marks: [],
    tiles: tiles.map((tile) => ({ ...tile, point: { ...tile.point } })),
    stats: { generated: count, accepted: count, rejected: 0, clipped: 0, fragments: 0, ...stats },
  };
}

export function fillMarkResult(marks: readonly MaterialMark[], stats: Partial<FillStats> = {}): FillResult {
  const count = marks.length;
  return {
    lines: [],
    points: [],
    marks: [...marks],
    tiles: [],
    stats: { generated: count, accepted: count, rejected: 0, clipped: 0, fragments: 0, ...stats },
  };
}

export function mergeFillResults(results: readonly FillResult[]): FillResult {
  const merged = emptyFillResult();
  const stats = { ...EMPTY_STATS };
  const lines: FillPolyline[] = [];
  const points: FillPoint[] = [];
  const marks: MaterialMark[] = [];
  const tiles: FillTilePlacement[] = [];

  for (const result of results) {
    lines.push(...result.lines);
    points.push(...result.points);
    marks.push(...result.marks);
    tiles.push(...result.tiles);
    stats.generated += result.stats.generated;
    stats.accepted += result.stats.accepted;
    stats.rejected += result.stats.rejected;
    stats.clipped += result.stats.clipped;
    stats.fragments += result.stats.fragments;
  }

  return { ...merged, lines, points, marks, tiles, stats };
}
