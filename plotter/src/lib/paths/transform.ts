/* eslint-disable @typescript-eslint/no-non-null-assertion --
   interpolatePaths checks equal lengths before corresponding-point access. */
import type { Polyline } from './types.ts';
import { clamp01, clonePoint, lerpPoint } from './types.ts';
import { signedArea, windingDirection } from './metrics.ts';

export function reversePath(points: Polyline) {
  return [...points].reverse().map(clonePoint);
}

export function normalizeOrientation(points: Polyline, direction: 'cw' | 'ccw') {
  const winding = windingDirection(points);
  if (winding === 'degenerate' || winding === direction) return points.map(clonePoint);
  return reversePath(points);
}

export function interpolatePaths(a: Polyline, b: Polyline, t: number) {
  if (a.length !== b.length) {
    throw new Error(`interpolatePaths requires equal point counts; received ${a.length} and ${b.length}`);
  }
  const clamped = clamp01(t);
  return a.map((point, index) => lerpPoint(point, b[index]!, clamped));
}

export function pathSignedArea(points: Polyline) {
  return signedArea(points);
}
