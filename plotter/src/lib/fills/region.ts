import type { AABB, Rect, Segment, Vec2 } from '$lib/geometry';
import {
  aabbForCircle,
  aabbForPolygon,
  aabbToRect,
  normalizeAABB,
  pointInPolygon,
  rectToAABB,
} from '$lib/geometry';
import type { FillPolyline, FillRegion } from './types.ts';

export interface FillRegionOutlineOptions {
  readonly segments?: number;
}

export interface FillSegmentClipOptions {
  readonly step?: number;
  readonly minSegmentLength?: number;
  readonly minSegmentLengthFraction?: number;
  readonly shortenBy?: number;
  readonly includeBoundary?: boolean;
  readonly accept?: (point: Vec2) => boolean;
  readonly role?: string;
  readonly width?: number;
}

export function fillRegionBounds(region: FillRegion): AABB {
  switch (region.kind) {
    case 'rect':
      return rectToAABB(region.rect);
    case 'aabb':
      return normalizeAABB(region.bounds);
    case 'circle':
      return aabbForCircle(region.circle);
    case 'polygon':
      return aabbForPolygon(region.polygon);
    case 'scalarMask':
      return normalizeAABB(region.bounds);
  }
}

export function fillRegionContains(region: FillRegion, point: Vec2): boolean {
  if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) return false;
  switch (region.kind) {
    case 'rect':
      return pointInRect(point, region.rect);
    case 'aabb':
      return pointInRect(point, aabbToRect(normalizeAABB(region.bounds)));
    case 'circle':
      return Math.hypot(point.x - region.circle.center.x, point.y - region.circle.center.y) <= region.circle.radius;
    case 'polygon':
      return pointInPolygon(point, region.polygon.points);
    case 'scalarMask':
      return pointInRect(point, aabbToRect(normalizeAABB(region.bounds))) &&
        region.field.sample(point.x, point.y, 0) >= (region.threshold ?? 0.5);
  }
}

export function fillRegionOutline(region: FillRegion, options: FillRegionOutlineOptions = {}): Vec2[] {
  switch (region.kind) {
    case 'rect':
      return rectOutline(region.rect);
    case 'aabb':
      return rectOutline(aabbToRect(normalizeAABB(region.bounds)));
    case 'scalarMask':
      return rectOutline(aabbToRect(normalizeAABB(region.bounds)));
    case 'polygon':
      return region.polygon.points.map((point) => ({ ...point }));
    case 'circle': {
      const segments = Math.max(8, Math.round(options.segments ?? 96));
      return Array.from({ length: segments }, (_, index) => {
        const angle = (index / segments) * Math.PI * 2;
        return {
          x: region.circle.center.x + Math.cos(angle) * region.circle.radius,
          y: region.circle.center.y + Math.sin(angle) * region.circle.radius,
        };
      });
    }
  }
}

export function clipSegmentToFillRegion(
  segment: Segment,
  region: FillRegion,
  options: FillSegmentClipOptions = {},
): FillPolyline[] {
  const length = Math.hypot(segment.b.x - segment.a.x, segment.b.y - segment.a.y);
  if (length === 0 || !Number.isFinite(length)) return [];
  const step = Math.max(Number.EPSILON, options.step ?? 1);
  const steps = Math.max(1, Math.ceil(length / step));
  const fragments: FillPolyline[] = [];
  let current: Vec2[] = [];

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const point = {
      x: segment.a.x + (segment.b.x - segment.a.x) * t,
      y: segment.a.y + (segment.b.y - segment.a.y) * t,
    };
    if (fillRegionContains(region, point) && (options.accept?.(point) ?? true)) current.push(point);
    else {
      pushFragment(fragments, current, options);
      current = [];
    }
  }
  pushFragment(fragments, current, options);
  return fragments;
}

export function clipPolylineToFillRegion(
  points: readonly Vec2[],
  region: FillRegion,
  options: FillSegmentClipOptions = {},
): FillPolyline[] {
  const out: FillPolyline[] = [];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    if (!a || !b) continue;
    out.push(...clipSegmentToFillRegion({ a, b }, region, options));
  }
  return out;
}

export function aabbToFillRect(bounds: AABB): Rect {
  return aabbToRect(normalizeAABB(bounds));
}

function pushFragment(fragments: FillPolyline[], points: readonly Vec2[], options: FillSegmentClipOptions): void {
  if (points.length < 2) return;
  const shortened = shortenPolyline(points, Math.max(0, options.shortenBy ?? 0));
  const minLength = Math.max(
    0,
    options.minSegmentLength ?? 0,
    (options.minSegmentLengthFraction ?? 0) * polylineLength(points),
  );
  if (polylineLength(shortened) < minLength) return;
  fragments.push({
    points: shortened.map((point) => ({ ...point })),
    role: options.role,
    width: options.width,
  });
}

function shortenPolyline(points: readonly Vec2[], amount: number): readonly Vec2[] {
  if (points.length < 2 || amount <= 0) return points;
  const length = polylineLength(points);
  if (length <= amount * 2) return points;
  return points.map((point, index) => {
    if (index === 0) {
      const next = points[1];
      return next ? moveToward(point, next, amount) : point;
    }
    if (index === points.length - 1) {
      const prev = points[index - 1];
      return prev ? moveToward(point, prev, amount) : point;
    }
    return point;
  });
}

function moveToward(a: Vec2, b: Vec2, distance: number): Vec2 {
  const length = Math.max(Number.EPSILON, Math.hypot(b.x - a.x, b.y - a.y));
  return {
    x: a.x + ((b.x - a.x) / length) * distance,
    y: a.y + ((b.y - a.y) / length) * distance,
  };
}

function polylineLength(points: readonly Vec2[]): number {
  let length = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    if (!a || !b) continue;
    length += Math.hypot(b.x - a.x, b.y - a.y);
  }
  return length;
}

function pointInRect(point: Vec2, rect: Rect): boolean {
  return point.x >= rect.x &&
    point.x <= rect.x + rect.width &&
    point.y >= rect.y &&
    point.y <= rect.y + rect.height;
}

function rectOutline(rect: Rect): Vec2[] {
  return [
    { x: rect.x, y: rect.y },
    { x: rect.x + rect.width, y: rect.y },
    { x: rect.x + rect.width, y: rect.y + rect.height },
    { x: rect.x, y: rect.y + rect.height },
  ];
}
