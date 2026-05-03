/* eslint-disable @typescript-eslint/no-non-null-assertion --
   Dot generation skips chunks without enough points before indexed access. */
import { stampPositions } from '$lib/paths';
import type { RibbonChunk, RibbonDot, RibbonDotOptions, RibbonEdgePoint, RibbonSpine } from './types.ts';

export function ribbonDots(
  _spine: RibbonSpine,
  chunks: readonly RibbonChunk[],
  options: RibbonDotOptions,
): readonly RibbonDot[] {
  if (!Number.isFinite(options.spacing) || options.spacing <= 0) {
    throw new Error('ribbonDots: spacing must be a positive finite number');
  }

  const dots: RibbonDot[] = [];
  for (let chunkIndex = 0; chunkIndex < chunks.length; chunkIndex++) {
    const chunk = chunks[chunkIndex]!;
    if (chunk.spine.length < 2) continue;
    const frames = stampPositions(chunk.spine, {
      spacing: options.spacing,
      phase: options.phase ?? 0,
      includeStart: true,
      includeEnd: false,
    });
    for (const frame of frames) {
      const width = widthAtLocalT(chunk.geometry.leftEdge, chunk.geometry.rightEdge, frame.t);
      const radius = options.radius ?? width * (options.radiusFromWidth ?? 0.5);
      dots.push({
        point: frame.point,
        t: frame.t,
        radius,
        chunkIndex,
        tangent: frame.tangent,
        normal: frame.normal,
      });
    }
  }
  return dots;
}

function widthAtLocalT(
  leftEdge: readonly RibbonEdgePoint[],
  rightEdge: readonly RibbonEdgePoint[],
  t: number,
): number {
  const n = Math.min(leftEdge.length, rightEdge.length);
  if (n === 0) return 0;
  const index = Math.max(0, Math.min(n - 1, Math.round(t * (n - 1))));
  const left = leftEdge[index]!;
  const right = rightEdge[index]!;
  return Math.hypot(left.x - right.x, left.y - right.y);
}
