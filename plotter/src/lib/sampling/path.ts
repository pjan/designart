import type { Rect, Vec2 } from '$lib/geometry';
import type { BoundsOptions, SamplingRuntime } from './types.ts';
import { assertPositiveFinite, inBounds } from './types.ts';

export type RectEdge = 'top' | 'right' | 'bottom' | 'left';

export function rectEdgePoints(options: BoundsOptions & {
  spacing: number;
  edges?: readonly RectEdge[];
  inset?: number;
  jitter?: number;
}, runtime?: SamplingRuntime): Vec2[] {
  assertPositiveFinite(options.spacing, 'spacing');
  const jitter = options.jitter ?? 0;
  if (jitter > 0 && !runtime) throw new Error('rectEdgePoints jitter requires an rng runtime');
  const inset = options.inset ?? 0;
  const edges = options.edges ?? ['top', 'right', 'bottom', 'left'];
  const points: Vec2[] = [];
  const jitterValue = () => runtime ? (runtime.rng.next() * 2 - 1) * jitter : 0;

  for (const edge of edges) {
    const horizontal = edge === 'top' || edge === 'bottom';
    const length = horizontal ? options.bounds.width : options.bounds.height;
    for (let d = 0; d <= length + Number.EPSILON; d += options.spacing) {
      if (edge === 'top') points.push({ x: options.bounds.x + d, y: options.bounds.y + inset + jitterValue() });
      if (edge === 'bottom') points.push({ x: options.bounds.x + d, y: options.bounds.y + options.bounds.height - inset + jitterValue() });
      if (edge === 'left') points.push({ x: options.bounds.x + inset + jitterValue(), y: options.bounds.y + d });
      if (edge === 'right') points.push({ x: options.bounds.x + options.bounds.width - inset + jitterValue(), y: options.bounds.y + d });
    }
  }

  return points.filter((point) => inBounds(point, options.bounds));
}

export function polylinePoints(options: {
  path: readonly Vec2[];
  spacing: number;
  closed?: boolean;
  includeEndpoints?: boolean;
  bounds?: Rect;
}): Vec2[] {
  assertPositiveFinite(options.spacing, 'spacing');
  if (options.path.length < 2) return [];
  const first = options.path[0];
  const points = options.closed && first ? [...options.path, first] : [...options.path];
  const out: Vec2[] = [];
  let nextDistance = options.includeEndpoints === false ? options.spacing : 0;

  for (let index = 0; index < points.length - 1; index++) {
    const a = points[index];
    const b = points[index + 1];
    if (!a || !b) continue;
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    if (length <= Number.EPSILON) continue;
    while (nextDistance <= length + Number.EPSILON) {
      const t = Math.max(0, Math.min(1, nextDistance / length));
      const point = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
      if (!options.bounds || inBounds(point, options.bounds)) out.push(point);
      nextDistance += options.spacing;
    }
    nextDistance -= length;
  }

  if (options.includeEndpoints && !options.closed) {
    const last = options.path[options.path.length - 1];
    if (last && (!options.bounds || inBounds(last, options.bounds))) {
      const existing = out[out.length - 1];
      if (!existing || Math.hypot(existing.x - last.x, existing.y - last.y) > Number.EPSILON) {
        out.push({ x: last.x, y: last.y });
      }
    }
  }

  return out;
}

