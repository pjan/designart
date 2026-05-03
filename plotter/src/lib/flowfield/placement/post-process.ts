import { PointProximityHash } from '$lib/sampling';
import type { FieldSampler, Streamline, TraceConfig } from '../streamline.ts';
import { traceStreamline } from '../streamline.ts';
import { DEFAULT_DTEST_RATIO } from './policies.ts';

export type PostProcessStep =
  | 'trimShort'
  | 'gapFill'
  | 'mergeNearlyAbutting'
  | 'repulsionRelaxation';

export interface PostProcessConfig {
  steps: PostProcessStep[];
  trimShortMinLength?: number;
  gapFillDSep?: number;
  gapFillMaxStreamlines?: number;
  mergeAbutDistThreshold?: number;
  mergeAngleThreshold?: number;
  relaxationIterations?: number;
  relaxationStrength?: number;
}

function endpointAngle(points: Streamline['points'], end: 'first' | 'last'): number {
  if (points.length < 2) return 0;
  const a = end === 'first' ? points[0] : points[points.length - 2];
  const b = end === 'first' ? points[1] : points[points.length - 1];
  if (!a || !b) return 0;
  return Math.atan2(b.y - a.y, b.x - a.x);
}

function angleDiff(a: number, b: number): number {
  let diff = Math.abs(a - b) % (Math.PI * 2);
  if (diff > Math.PI) diff = Math.PI * 2 - diff;
  return diff;
}

function polylineLength(points: Streamline['points']): number {
  let length = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    if (!a || !b) continue;
    length += Math.hypot(b.x - a.x, b.y - a.y);
  }
  return length;
}

function tryMergePair(
  a: Streamline,
  b: Streamline,
  threshold: number,
  angleThreshold: number,
): Streamline | null {
  const candidates = [
    [a.points, b.points],
    [b.points, a.points],
    [[...b.points].reverse(), a.points],
    [a.points, [...b.points].reverse()],
  ] as Array<[Streamline['points'], Streamline['points']]>;

  for (const [first, second] of candidates) {
    const firstEnd = first[first.length - 1];
    const secondStart = second[0];
    if (!firstEnd || !secondStart) continue;
    const dist = Math.hypot(firstEnd.x - secondStart.x, firstEnd.y - secondStart.y);
    if (dist > threshold) continue;
    if (angleDiff(endpointAngle(first, 'last'), endpointAngle(second, 'first')) > angleThreshold) {
      continue;
    }
    const points = [...first, ...second.slice(1)];
    return {
      ...a,
      seed: { x: points[0]?.x ?? a.seed.x, y: points[0]?.y ?? a.seed.y },
      points,
      seedIndex: 0,
      length: polylineLength(points),
      termination: { forward: b.termination.forward, backward: a.termination.backward },
    };
  }
  return null;
}

function mergeNearlyAbutting(streamlines: Streamline[], config: PostProcessConfig): Streamline[] {
  const threshold = config.mergeAbutDistThreshold ?? 10;
  const angleThreshold = config.mergeAngleThreshold ?? Math.PI / 6;
  const used = new Set<number>();
  const out: Streamline[] = [];
  for (let i = 0; i < streamlines.length; i++) {
    if (used.has(i)) continue;
    const a = streamlines[i];
    if (!a) continue;
    let merged = a;
    for (let j = i + 1; j < streamlines.length; j++) {
      if (used.has(j)) continue;
      const b = streamlines[j];
      if (!b) continue;
      const candidate = tryMergePair(a, b, threshold, angleThreshold);
      if (!candidate) continue;
      merged = candidate;
      used.add(j);
      break;
    }
    out.push(merged);
  }
  return out;
}

function relaxSeeds(
  streamlines: Streamline[],
  sampler: FieldSampler,
  config: PostProcessConfig,
  traceConfig: TraceConfig,
): Streamline[] {
  const iterations = config.relaxationIterations ?? 3;
  const strength = config.relaxationStrength ?? 0.1;
  let seeds = streamlines.map((line) => ({ ...line.seed }));
  for (let iter = 0; iter < iterations; iter++) {
    seeds = seeds.map((seed, idx) => {
      let fx = 0;
      let fy = 0;
      for (let j = 0; j < seeds.length; j++) {
        if (j === idx) continue;
        const other = seeds[j];
        if (!other) continue;
        const dx = seed.x - other.x;
        const dy = seed.y - other.y;
        const d2 = Math.max(1, dx * dx + dy * dy);
        fx += dx / d2;
        fy += dy / d2;
      }
      const speed = sampler.sample(seed.x, seed.y).speed;
      const speedScale = 1 / Math.max(0.25, speed);
      const bounds = traceConfig.bounds;
      return {
        x: Math.max(bounds.x, Math.min(bounds.x + bounds.width, seed.x + fx * strength * speedScale)),
        y: Math.max(bounds.y, Math.min(bounds.y + bounds.height, seed.y + fy * strength * speedScale)),
      };
    });
  }
  return seeds.map((seed, idx) => traceStreamline(sampler, seed, traceConfig, idx));
}

function gapFill(
  streamlines: Streamline[],
  sampler: FieldSampler,
  config: PostProcessConfig,
  traceConfig: TraceConfig,
): Streamline[] {
  const dSep = config.gapFillDSep ?? Math.max(1, traceConfig.stepSize ?? 5);
  const bounds = traceConfig.bounds;
  const hash = new PointProximityHash(dSep, bounds.width, bounds.height);
  for (const line of streamlines) hash.insertPoints(line.points);

  const added: Streamline[] = [];
  const maxAdded = config.gapFillMaxStreamlines ?? Infinity;
  for (let y = bounds.y + dSep / 2; y <= bounds.y + bounds.height; y += dSep) {
    for (let x = bounds.x + dSep / 2; x <= bounds.x + bounds.width; x += dSep) {
      if (added.length >= maxAdded) return [...streamlines, ...added];
      if (hash.hasNearPoint(x, y, dSep)) continue;
      const line = traceStreamline(sampler, { x, y }, {
        ...traceConfig,
        proximity: hash,
        dTest: dSep * DEFAULT_DTEST_RATIO,
      }, streamlines.length + added.length);
      if (line.length < dSep) continue;
      added.push(line);
      hash.insertPoints(line.points);
    }
  }
  return [...streamlines, ...added];
}

export function applyPostProcess(
  streamlines: Streamline[],
  sampler: FieldSampler,
  config: PostProcessConfig,
  traceConfig: TraceConfig,
): Streamline[] {
  let current = streamlines;
  for (const step of config.steps) {
    if (step === 'trimShort') {
      const min = config.trimShortMinLength ?? 0;
      current = current.filter((line) => line.length >= min);
    } else if (step === 'mergeNearlyAbutting') {
      current = mergeNearlyAbutting(current, config);
    } else if (step === 'repulsionRelaxation') {
      current = relaxSeeds(current, sampler, config, traceConfig);
    } else if (step === 'gapFill') {
      current = gapFill(current, sampler, config, traceConfig);
    }
  }
  return current;
}
