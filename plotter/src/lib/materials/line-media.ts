import type { Polyline } from '$lib/paths';
import { buildArcLengthTable, sampleAtDistance } from '$lib/paths';
import type { RandomStream } from '$lib/random';
import type { MaterialMark, PencilLineOptions, CrayonLineOptions } from './types.ts';

/**
 * Scattered semi-transparent dots along a path simulating pencil marks.
 * Sparse, light, irregular with optional pressure variation.
 */
export function pencilLineMarks(
  path: Polyline,
  options: PencilLineOptions,
  rng: RandomStream,
): readonly MaterialMark[] {
  if (path.length < 2) return [];

  const density = options.density ?? 2;
  const radius = options.radius ?? 0.8;
  const jitter = options.jitter ?? 1.5;
  const opacity = options.opacity ?? 0.3;
  const pressureVariation = options.pressureVariation ?? 0.2;

  const table = buildArcLengthTable(path);
  const totalLength = table.totalLength;
  if (totalLength <= 0) return [];

  const count = Math.max(1, Math.round(totalLength * density));
  const out: MaterialMark[] = [];

  for (let i = 0; i < count; i++) {
    const d = rng.float(0, totalLength);
    const sample = sampleAtDistance(table, d);
    const pressure = 1 - pressureVariation * rng.float(0, 1);
    const ox = rng.float(-jitter, jitter);
    const oy = rng.float(-jitter, jitter);
    out.push({
      kind: 'dot',
      center: { x: sample.point.x + ox, y: sample.point.y + oy },
      radius: radius * pressure,
      opacity: opacity * pressure,
    });
  }

  return out;
}

/**
 * Denser, waxy marks along a path simulating crayon.
 * Higher density than pencil with wax-gap probability and edge roughness.
 */
export function crayonLineMarks(
  path: Polyline,
  options: CrayonLineOptions,
  rng: RandomStream,
): readonly MaterialMark[] {
  if (path.length < 2) return [];

  const density = options.density ?? 6;
  const radius = options.radius ?? 1.2;
  const jitter = options.jitter ?? 2.0;
  const opacity = options.opacity ?? 0.5;
  const pressureVariation = options.pressureVariation ?? 0.15;
  const waxGapProbability = options.waxGapProbability ?? 0.08;
  const edgeRoughness = options.edgeRoughness ?? 1.0;

  const table = buildArcLengthTable(path);
  const totalLength = table.totalLength;
  if (totalLength <= 0) return [];

  const count = Math.max(1, Math.round(totalLength * density));
  const out: MaterialMark[] = [];

  for (let i = 0; i < count; i++) {
    if (rng.next() < waxGapProbability) continue;

    const d = rng.float(0, totalLength);
    const sample = sampleAtDistance(table, d);
    const pressure = 1 - pressureVariation * rng.float(0, 1);
    const rough = edgeRoughness * jitter;
    const ox = rng.float(-rough, rough);
    const oy = rng.float(-rough, rough);
    out.push({
      kind: 'dot',
      center: { x: sample.point.x + ox, y: sample.point.y + oy },
      radius: radius * (0.8 + 0.4 * rng.next()) * pressure,
      opacity: opacity * pressure,
    });
  }

  return out;
}
