import { aabbToRect } from '$lib/geometry';
import type { RandomStream } from '$lib/random';
import {
  gridPoints,
  hexGridPoints,
  phyllotaxisPoints,
  r2Points,
} from '$lib/sampling';
import type { FillResult, FillTilePlacement, TileFillOptions } from './types.ts';
import { acceptFillDensity } from './density.ts';
import { sampleFillOrientation } from './orientation.ts';
import { fillRegionBounds, fillRegionContains } from './region.ts';
import { fillTileResult } from './result.ts';

export function generateTileFill(options: TileFillOptions, runtime?: { rng: RandomStream }): FillResult {
  const bounds = aabbToRect(fillRegionBounds(options.region));
  const maxTiles = Math.max(0, Math.floor(options.maxTiles ?? Number.POSITIVE_INFINITY));
  const count = Number.isFinite(maxTiles) ? Math.max(maxTiles, 1) : Math.max(1, Math.ceil((bounds.width * bounds.height) / Math.max(1, options.spacing * options.spacing)));
  const raw = options.lattice === 'grid'
    ? gridPoints({ bounds, spacing: options.spacing, jitterSigma: options.positionJitter }, runtime)
    : options.lattice === 'hex'
      ? hexGridPoints({ bounds, spacing: options.spacing, jitterSigma: options.positionJitter }, runtime)
      : options.lattice === 'phyllotaxis'
        ? phyllotaxisPoints({ bounds, count, radius: Math.min(bounds.width, bounds.height) * 0.5 })
        : r2Points({ bounds, count });
  const scale = normalizeScale(options.scale);
  const tiles: FillTilePlacement[] = [];
  let rejected = 0;
  const rng = runtime?.rng;

  for (const point of raw) {
    if (tiles.length >= maxTiles) break;
    if (!fillRegionContains(options.region, point)) {
      rejected++;
      continue;
    }
    if (options.density && rng && !acceptFillDensity(options.density, point, rng)) {
      rejected++;
      continue;
    }
    tiles.push({
      point: { ...point },
      angle: sampleFillOrientation(options.orientation, point),
      scale: scale[0] === scale[1] ? scale[0] : (rng ? rng.float(scale[0], scale[1]) : (scale[0] + scale[1]) * 0.5),
      role: 'tile',
    });
  }

  return fillTileResult(tiles, { generated: raw.length, accepted: tiles.length, rejected });
}

function normalizeScale(scale: TileFillOptions['scale']): readonly [number, number] {
  if (typeof scale === 'number') return [Math.max(0.1, scale), Math.max(0.1, scale)];
  if (Array.isArray(scale)) return [Math.min(scale[0], scale[1]), Math.max(scale[0], scale[1])];
  return [1, 1];
}
