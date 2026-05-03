import type { Vec2 } from '$lib/geometry';
import type { BoundsOptions, CountOptions } from './types.ts';
import { inBounds } from './types.ts';

export function phyllotaxisPoints(options: BoundsOptions & CountOptions & {
  center?: Vec2;
  radius?: number;
  startIndex?: number;
  angleOffset?: number;
}): Vec2[] {
  const center = options.center ?? {
    x: options.bounds.x + options.bounds.width / 2,
    y: options.bounds.y + options.bounds.height / 2,
  };
  const radius = options.radius ?? Math.min(options.bounds.width, options.bounds.height) / 2;
  const startIndex = options.startIndex ?? 0;
  const angleOffset = options.angleOffset ?? 0;
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const points: Vec2[] = [];

  for (let i = 0; i < options.count; i++) {
    const n = startIndex + i;
    const r = radius * Math.sqrt((i + 0.5) / options.count);
    const theta = angleOffset + n * goldenAngle;
    const point = { x: center.x + Math.cos(theta) * r, y: center.y + Math.sin(theta) * r };
    if (inBounds(point, options.bounds)) points.push(point);
  }

  return points;
}

