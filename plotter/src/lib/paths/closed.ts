import type { ClosePathOptions, Polyline, PolylineSegmentRef, SamplingOptions } from './types.ts';
import { dist } from './types.ts';

const DEFAULT_EPSILON = 1e-10;

function indexed<T>(items: readonly T[], index: number, label: string): T {
  const item = items[index];
  if (!item) throw new Error(`${label} at index ${index} is missing`);
  return item;
}

export function isClosedPath(path: Polyline, epsilon?: number): boolean {
  if (path.length < 2) return false;
  const eps = epsilon ?? DEFAULT_EPSILON;
  return dist(indexed(path, 0, 'path point'), indexed(path, path.length - 1, 'path point')) <= eps;
}

export function closePath(path: Polyline, options?: ClosePathOptions): Polyline {
  if (path.length === 0) return [];
  if (path.length === 1) {
    const point = indexed(path, 0, 'path point');
    return [{ x: point.x, y: point.y }];
  }

  const epsilon = options?.epsilon ?? DEFAULT_EPSILON;
  const duplicateEndpoint = options?.duplicateEndpoint ?? false;
  const first = indexed(path, 0, 'path point');
  const last = indexed(path, path.length - 1, 'path point');
  const alreadyClosed = dist(first, last) <= epsilon;

  if (duplicateEndpoint) {
    // Consumer wants explicit first-point duplication at end
    if (alreadyClosed) {
      return path.map(p => ({ x: p.x, y: p.y }));
    }
    const result = path.map(p => ({ x: p.x, y: p.y }));
    result.push({ x: first.x, y: first.y });
    return result;
  }

  // Virtual closure: remove duplicate endpoint if present
  if (alreadyClosed) {
    return path.slice(0, -1).map(p => ({ x: p.x, y: p.y }));
  }
  return path.map(p => ({ x: p.x, y: p.y }));
}

export function polylineToSegments(path: Polyline, options?: SamplingOptions): PolylineSegmentRef[] {
  if (path.length < 2) return [];

  const closed = options?.closed ?? false;
  const segments: PolylineSegmentRef[] = [];
  const count = closed ? path.length : path.length - 1;

  for (let i = 0; i < count; i++) {
    const startIndex = i;
    const endIndex = closed ? (i + 1) % path.length : i + 1;
    const start = indexed(path, startIndex, 'path point');
    const end = indexed(path, endIndex, 'path point');
    const length = dist(start, end);
    segments.push({ start, end, startIndex, endIndex, length });
  }

  return segments;
}
