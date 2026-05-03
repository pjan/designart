import type { ArcLengthTable, PathFrame, Polyline, SamplingOptions, StampOptions } from './types.ts';
import { assertPositiveFinite } from './types.ts';
import { frameAtDistance } from './frames.ts';
import {
  asArcLengthTable,
  fallbackFrame,
  sampleAtDistance,
  sampleAtT,
} from './path-eval.ts';

export {
  asArcLengthTable,
  fallbackFrame,
  sampleAtDistance,
  sampleAtT,
};

export function pointAtDistance(
  tableOrPoints: ArcLengthTable | Polyline,
  distance: number,
  options: SamplingOptions = {},
) {
  return sampleAtDistance(tableOrPoints, distance, options).point;
}

export function pointAtT(
  tableOrPoints: ArcLengthTable | Polyline,
  t: number,
  options: SamplingOptions = {},
) {
  return sampleAtT(tableOrPoints, t, options).point;
}

function normalizePhase(phase: number, spacing: number): number {
  return ((phase % spacing) + spacing) % spacing;
}

function isDuplicateDistance(a: number, b: number): boolean {
  return Math.abs(a - b) <= 1e-9;
}

export function stampPositions(
  tableOrPoints: ArcLengthTable | Polyline,
  options: StampOptions,
): PathFrame[] {
  assertPositiveFinite(options.spacing, 'spacing');
  const table = asArcLengthTable(tableOrPoints, options);
  const out: PathFrame[] = [];
  const includeStart = options.includeStart ?? true;
  const includeEnd = options.includeEnd ?? false;
  const phase = normalizePhase(options.phase ?? 0, options.spacing);
  const push = (distance: number) => {
    if (out.some((sample) => isDuplicateDistance(sample.distance, distance))) return;
    out.push(frameAtDistance(table, distance, options));
  };

  if (includeStart) push(0);
  let distance = phase === 0 && includeStart ? options.spacing : phase;
  while (distance <= table.totalLength) {
    push(distance);
    distance += options.spacing;
  }
  if (includeEnd) push(table.totalLength);
  return out;
}
