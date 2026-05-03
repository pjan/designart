import type { Vec2 } from '$lib/geometry';
import type { PathFrame } from '$lib/paths';
import type { RibbonCapOptions, RibbonCapType, RibbonEdgePoint } from './types.ts';

export function capPoints(
  edgeStart: RibbonEdgePoint,
  edgeEnd: RibbonEdgePoint,
  frame: PathFrame,
  cap: RibbonCapType,
  options: RibbonCapOptions = {},
): readonly Vec2[] {
  switch (cap) {
    case 'butt':
      return [edgeStart, edgeEnd];
    case 'square': {
      const halfWidth = Math.max(edgeStart.width, edgeEnd.width) * 0.5;
      return [
        {
          x: edgeStart.x - frame.tangent.x * halfWidth,
          y: edgeStart.y - frame.tangent.y * halfWidth,
        },
        {
          x: edgeEnd.x - frame.tangent.x * halfWidth,
          y: edgeEnd.y - frame.tangent.y * halfWidth,
        },
      ];
    }
    case 'round':
      return roundCapPoints(edgeStart, edgeEnd, frame, options.roundSegments ?? 8);
    case 'taper':
      return [edgeStart, frame.point, edgeEnd];
  }
}

function roundCapPoints(
  edgeStart: RibbonEdgePoint,
  edgeEnd: RibbonEdgePoint,
  frame: PathFrame,
  segments: number,
): readonly Vec2[] {
  const count = Math.max(2, Math.floor(segments));
  const radius = Math.max(edgeStart.width, edgeEnd.width) * 0.5;
  const base = Math.atan2(-frame.tangent.y, -frame.tangent.x);
  const points: Vec2[] = [];
  for (let i = 0; i <= count; i++) {
    const a = base - Math.PI * 0.5 + (Math.PI * i) / count;
    points.push({
      x: frame.point.x + Math.cos(a) * radius,
      y: frame.point.y + Math.sin(a) * radius,
    });
  }
  return points;
}
