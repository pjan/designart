import type { Polyline, ResampleByCountOptions, ResampleBySpacingOptions } from './types.ts';
import { assertPositiveFinite } from './types.ts';
import { buildArcLengthTable } from './metrics.ts';
import { pointAtDistance } from './sample.ts';

export function resampleBySpacing(points: Polyline, options: ResampleBySpacingOptions) {
  assertPositiveFinite(options.spacing, 'spacing');
  const table = buildArcLengthTable(points, options);
  const includeStart = options.includeStart ?? true;
  const includeEnd = options.includeEnd ?? false;
  const out = [];
  if (includeStart) out.push(pointAtDistance(table, 0));
  let distance = includeStart ? options.spacing : 0;
  while (distance <= table.totalLength) {
    out.push(pointAtDistance(table, distance));
    distance += options.spacing;
  }
  if (includeEnd && (out.length === 0 || Math.abs((table.totalLength) - (distance - options.spacing)) > 1e-9)) {
    out.push(pointAtDistance(table, table.totalLength));
  }
  return out;
}

export function resampleByCount(points: Polyline, options: ResampleByCountOptions) {
  if (!Number.isInteger(options.count) || options.count < 0) {
    throw new Error('count must be a non-negative integer');
  }
  if (options.count === 0) return [];
  const includeEndpoints = options.includeEndpoints ?? true;
  const table = buildArcLengthTable(points, options);
  if (options.count === 1) return [pointAtDistance(table, includeEndpoints ? 0 : table.totalLength / 2)];
  const divisor = includeEndpoints ? options.count - 1 : options.count + 1;
  const start = includeEndpoints ? 0 : 1;
  return Array.from({ length: options.count }, (_, index) => {
    const t = (index + start) / divisor;
    return pointAtDistance(table, t * table.totalLength);
  });
}

