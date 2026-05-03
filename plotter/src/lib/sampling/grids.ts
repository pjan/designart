import type { Vec2 } from '$lib/geometry';
import type { BoundsOptions, CountOptions, GridAlignment, SamplingRuntime } from './types.ts';
import { assertPositiveFinite, inBounds } from './types.ts';

function gaussian(runtime: SamplingRuntime): number {
  const u1 = Math.max(1e-9, runtime.rng.next());
  const u2 = runtime.rng.next();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

function alignmentAngle(alignment?: GridAlignment): number {
  if (!alignment || alignment.mode === 'canvas') return 0;
  return alignment.angle;
}

function rotateAround(point: Vec2, center: Vec2, angle: number): Vec2 {
  const dx = point.x - center.x;
  const dy = point.y - center.y;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return {
    x: center.x + dx * c - dy * s,
    y: center.y + dx * s + dy * c,
  };
}

function makeGrid(options: BoundsOptions & Partial<CountOptions> & {
  spacing: number;
  jitterSigma?: number;
  alignment?: GridAlignment;
}, runtime: SamplingRuntime | undefined, hex: boolean): Vec2[] {
  assertPositiveFinite(options.spacing, 'spacing');
  const jitter = options.jitterSigma ?? 0;
  if (jitter > 0 && !runtime) throw new Error('grid jitter requires an rng runtime');
  const angle = alignmentAngle(options.alignment);
  const center = {
    x: options.bounds.x + options.bounds.width / 2,
    y: options.bounds.y + options.bounds.height / 2,
  };
  const diagonal = Math.hypot(options.bounds.width, options.bounds.height);
  const rowStep = hex ? options.spacing * Math.sqrt(3) / 2 : options.spacing;
  const points: Vec2[] = [];
  let row = 0;

  for (let y = center.y - diagonal / 2; y <= center.y + diagonal / 2; y += rowStep) {
    const offset = hex && row % 2 === 1 ? options.spacing / 2 : 0;
    for (let x = center.x - diagonal / 2 + offset; x <= center.x + diagonal / 2; x += options.spacing) {
      const jittered = {
        x: x + (runtime ? gaussian(runtime) * jitter : 0),
        y: y + (runtime ? gaussian(runtime) * jitter : 0),
      };
      const point = rotateAround(jittered, center, angle);
      if (inBounds(point, options.bounds)) points.push(point);
    }
    row++;
  }

  return options.count ? points.slice(0, options.count) : points;
}

export function gridPoints(options: BoundsOptions & Partial<CountOptions> & {
  spacing: number;
  jitterSigma?: number;
  alignment?: GridAlignment;
}, runtime?: SamplingRuntime): Vec2[] {
  return makeGrid(options, runtime, false);
}

export function hexGridPoints(options: BoundsOptions & Partial<CountOptions> & {
  spacing: number;
  jitterSigma?: number;
  alignment?: GridAlignment;
}, runtime?: SamplingRuntime): Vec2[] {
  return makeGrid(options, runtime, true);
}

