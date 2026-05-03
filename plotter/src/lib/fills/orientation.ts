import { sampleDerivatives } from '$lib/scalarfield';
import type { Vec2 } from '$lib/geometry';
import type { FillOrientationSource } from './types.ts';

export function sampleFillOrientation(source: FillOrientationSource | undefined, point: Vec2): number {
  if (!source) return 0;
  const angle = orientation(source, point);
  return Number.isFinite(angle) ? angle : 0;
}

function orientation(source: FillOrientationSource, point: Vec2): number {
  if (source.type === 'angle') return source.angle;
  if (source.type === 'scalarGradient') {
    const derivatives = sampleDerivatives(source.field, point.x, point.y, source.epsilon ?? 1);
    return Math.atan2(derivatives.gradient.y, derivatives.gradient.x) + (source.rotate ?? 0);
  }
  const sample = source.sampler.sample(point.x, point.y);
  return sample.angle + (source.rotate ?? 0);
}
