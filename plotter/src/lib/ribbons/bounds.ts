import { aabbForPolygon } from '$lib/geometry';
import type { AABB } from '$lib/geometry';
import type { RibbonGeometry, RibbonPolygon, RibbonSafeBoundsOptions, RibbonSafeInsetOptions } from './types.ts';

export function ribbonBounds(ribbon: RibbonPolygon | RibbonGeometry): AABB {
  if (ribbon.points.length === 0) return { minX: 0, minY: 0, maxX: 0, maxY: 0 };
  return aabbForPolygon({ type: 'polygon', points: ribbon.points });
}

export function ribbonSafeInset(options: RibbonSafeInsetOptions): number {
  const { borderWidth, marginInset, edgeBleed, stepLength, width } = options;
  return Math.max(0, borderWidth + marginInset + Math.max(stepLength, width * 0.5) - edgeBleed);
}

export function ribbonSafeBounds(options: RibbonSafeBoundsOptions): AABB {
  const inset = ribbonSafeInset(options);
  return {
    minX: inset,
    minY: inset,
    maxX: Math.max(inset, options.canvasWidth - inset),
    maxY: Math.max(inset, options.canvasHeight - inset),
  };
}
