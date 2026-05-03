/* eslint-disable @typescript-eslint/no-non-null-assertion --
   Dynamic-programming cells and prepared path indices are bounded by loops. */
import type { PathDistanceOptions, Polyline } from './types.ts';
import { dist } from './types.ts';
import { resampleByCount } from './resample.ts';

function prepare(points: Polyline, options: PathDistanceOptions = {}) {
  return options.resampleCount == null
    ? points
    : resampleByCount(points, { count: options.resampleCount, closed: options.closed });
}

function nearestDistance(point: { x: number; y: number }, points: Polyline): number {
  let best = Infinity;
  for (const other of points) best = Math.min(best, dist(point, other));
  return best;
}

export function directedHausdorffDistance(a: Polyline, b: Polyline, options: PathDistanceOptions = {}): number {
  const aa = prepare(a, options);
  const bb = prepare(b, options);
  if (aa.length === 0 && bb.length === 0) return 0;
  if (aa.length === 0 || bb.length === 0) return Infinity;
  let worst = 0;
  for (const point of aa) worst = Math.max(worst, nearestDistance(point, bb));
  return worst;
}

export function hausdorffDistance(a: Polyline, b: Polyline, options: PathDistanceOptions = {}): number {
  return Math.max(directedHausdorffDistance(a, b, options), directedHausdorffDistance(b, a, options));
}

export function discreteFrechetDistance(a: Polyline, b: Polyline, options: PathDistanceOptions = {}): number {
  const aa = prepare(a, options);
  const bb = prepare(b, options);
  if (aa.length === 0 && bb.length === 0) return 0;
  if (aa.length === 0 || bb.length === 0) return Infinity;
  const rows = aa.length;
  const cols = bb.length;
  const dp = new Array<number>(rows * cols).fill(Infinity);
  const idx = (row: number, col: number) => row * cols + col;
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const d = dist(aa[row]!, bb[col]!);
      if (row === 0 && col === 0) dp[idx(row, col)] = d;
      else {
        const prev = Math.min(
          row > 0 ? dp[idx(row - 1, col)]! : Infinity,
          col > 0 ? dp[idx(row, col - 1)]! : Infinity,
          row > 0 && col > 0 ? dp[idx(row - 1, col - 1)]! : Infinity,
        );
        dp[idx(row, col)] = Math.max(d, prev);
      }
    }
  }
  return dp[idx(rows - 1, cols - 1)] ?? Infinity;
}
