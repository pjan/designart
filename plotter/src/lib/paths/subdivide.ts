import type { Vec2 } from '$lib/geometry';
import type { Polyline, SubdivideOptions } from './types.ts';
import { lerpPoint } from './types.ts';

function indexed<T>(items: readonly T[], index: number, label: string): T {
  const item = items[index];
  if (!item) throw new Error(`${label} at index ${index} is missing`);
  return item;
}

/**
 * Standalone Chaikin corner-cutting subdivision.
 * Doubles point count (approximately) per iteration.
 * Preserves first and last points of open paths.
 */
export function subdivideChaikin(path: Polyline, options?: SubdivideOptions): Polyline {
  if (path.length === 0) return [];
  if (path.length === 1) {
    const point = indexed(path, 0, 'path point');
    return [{ x: point.x, y: point.y }];
  }

  const iterations = options?.iterations ?? 1;
  let current: Vec2[] = path.map(p => ({ x: p.x, y: p.y }));

  for (let iter = 0; iter < iterations; iter++) {
    if (current.length < 2) break;
    const first = indexed(current, 0, 'path point');
    const next: Vec2[] = [{ x: first.x, y: first.y }];

    for (let i = 0; i < current.length - 1; i++) {
      const a = indexed(current, i, 'path point');
      const b = indexed(current, i + 1, 'path point');
      next.push(lerpPoint(a, b, 0.25));
      next.push(lerpPoint(a, b, 0.75));
    }

    const last = indexed(current, current.length - 1, 'path point');
    next.push({ x: last.x, y: last.y });
    current = next;
  }

  return current;
}
