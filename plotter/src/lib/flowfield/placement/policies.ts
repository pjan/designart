import type { Vec2 } from '$lib/geometry';
import { PointProximityHash } from '$lib/sampling';
import {
  traceStreamline,
  type FieldSampler,
  type Streamline,
  type StreamlinePoint,
  type TraceConfig,
} from '../streamline.ts';

export type PlacementPolicy =
  | 'acceptAll'
  | 'randomReject'
  | 'occupancyMask'
  | 'longestOfK'
  | 'jobardLefer'
  | 'farthestPoint'
  | 'hierarchical';

export interface PlacementPolicyConfig {
  type: PlacementPolicy;
  dSep: number;
  dTest?: number;
  k?: number;
  hierarchyLevels?: number;
  hierarchyScaleFactor?: number;
  minLength?: number;
  maxStreamlines?: number;
  maxAttempts?: number;
}

export const DEFAULT_DTEST_RATIO = 0.5;

export interface PlacementContext {
  sampler: FieldSampler;
  seeds: Vec2[];
  traceConfig: TraceConfig;
  policy: PlacementPolicyConfig;
}

function makeHash(context: PlacementContext): PointProximityHash {
  const bounds = context.traceConfig.bounds;
  return new PointProximityHash(context.policy.dSep, bounds.width, bounds.height);
}

function acceptsLength(line: Streamline, minLength = 0): boolean {
  return line.length >= minLength;
}

function insertLine(hash: PointProximityHash, line: Streamline): void {
  hash.insertPoints(line.points);
}

function traceWithHash(
  context: PlacementContext,
  seed: Vec2,
  hash?: PointProximityHash,
  dTest = context.policy.dTest ?? context.policy.dSep * DEFAULT_DTEST_RATIO,
  id = 0,
): Streamline {
  return traceStreamline(context.sampler, seed, {
    ...context.traceConfig,
    proximity: hash,
    dTest,
  }, id);
}

function randomReject(context: PlacementContext): Streamline[] {
  const hash = makeHash(context);
  const out: Streamline[] = [];
  const max = context.policy.maxStreamlines ?? Infinity;
  const minLength = context.policy.minLength ?? 0;
  for (const seed of context.seeds) {
    if (out.length >= max) break;
    if (hash.hasNearPoint(seed.x, seed.y, context.policy.dSep)) continue;
    const line = traceWithHash(context, seed, hash, undefined, out.length);
    if (!acceptsLength(line, minLength)) continue;
    out.push(line);
    insertLine(hash, line);
  }
  return out;
}

function acceptAll(context: PlacementContext): Streamline[] {
  const max = context.policy.maxStreamlines ?? context.seeds.length;
  return context.seeds
    .slice(0, max)
    .map((seed, idx) => traceStreamline(context.sampler, seed, context.traceConfig, idx))
    .filter((line) => acceptsLength(line, context.policy.minLength ?? 0));
}

function occupancyMask(context: PlacementContext): Streamline[] {
  const bounds = context.traceConfig.bounds;
  const cellSize = Math.max(1, context.policy.dSep);
  const occupied = new Set<string>();
  const key = (x: number, y: number): string => {
    const cx = Math.floor((x - bounds.x) / cellSize);
    const cy = Math.floor((y - bounds.y) / cellSize);
    return `${cx},${cy}`;
  };
  const out: Streamline[] = [];
  const max = context.policy.maxStreamlines ?? Infinity;
  for (const seed of context.seeds) {
    if (out.length >= max) break;
    if (occupied.has(key(seed.x, seed.y))) continue;
    const line = traceStreamline(context.sampler, seed, context.traceConfig, {
      shouldStop: (point) => occupied.has(key(point.x, point.y)) ? 'tooClose' : false,
    }, out.length);
    if (!acceptsLength(line, context.policy.minLength ?? 0)) continue;
    out.push(line);
    for (const point of line.points) occupied.add(key(point.x, point.y));
  }
  return out;
}

function longestOfK(context: PlacementContext): Streamline[] {
  const hash = makeHash(context);
  const out: Streamline[] = [];
  const k = Math.max(1, context.policy.k ?? 4);
  const max = context.policy.maxStreamlines ?? Infinity;
  const minLength = context.policy.minLength ?? 0;
  for (let i = 0; i < context.seeds.length && out.length < max; i += k) {
    let best: Streamline | null = null;
    for (const seed of context.seeds.slice(i, i + k)) {
      if (hash.hasNearPoint(seed.x, seed.y, context.policy.dSep)) continue;
      const line = traceWithHash(context, seed, hash, undefined, out.length);
      if (!best || line.length > best.length) best = line;
    }
    if (!best || !acceptsLength(best, minLength)) continue;
    out.push(best);
    insertLine(hash, best);
  }
  return out;
}

function pointAngle(point: StreamlinePoint): number {
  return point.travelAngle ?? point.angle;
}

function jobardLefer(context: PlacementContext): Streamline[] {
  const hash = makeHash(context);
  const out: Streamline[] = [];
  const queue: Streamline[] = [];
  const max = context.policy.maxStreamlines ?? 1000;
  const dTest = context.policy.dTest ?? context.policy.dSep * DEFAULT_DTEST_RATIO;
  const minLength = context.policy.minLength ?? 0;
  const exhausted = new Set<string>();
  const maxAttempts = context.policy.maxAttempts ?? Infinity;
  let attempts = 0;
  const initialSeeds = context.seeds.length > 0 ? context.seeds : [{
    x: context.traceConfig.bounds.x + context.traceConfig.bounds.width / 2,
    y: context.traceConfig.bounds.y + context.traceConfig.bounds.height / 2,
  }];
  for (const seed of initialSeeds) {
    if (out.length >= max) break;
    if (hash.hasNearPoint(seed.x, seed.y, context.policy.dSep)) continue;
    const line = traceWithHash(context, seed, hash, dTest, out.length);
    if (!acceptsLength(line, minLength)) continue;
    out.push(line);
    queue.push(line);
    insertLine(hash, line);
  }

  while (queue.length > 0 && out.length < max) {
    const current = queue.shift();
    if (!current) break;
    for (const point of current.points) {
      if (out.length >= max) break;
      const angle = pointAngle(point) + Math.PI / 2;
      for (const side of [-1, 1]) {
        if (attempts++ >= maxAttempts) return out;
        const candidateKey = `${current.id}:${point.x.toFixed(2)}:${point.y.toFixed(2)}:${side}`;
        if (exhausted.has(candidateKey)) continue;
        exhausted.add(candidateKey);
        const seed = {
          x: point.x + Math.cos(angle) * context.policy.dSep * side,
          y: point.y + Math.sin(angle) * context.policy.dSep * side,
        };
        const bounds = context.traceConfig.bounds;
        if (
          seed.x < bounds.x ||
          seed.x > bounds.x + bounds.width ||
          seed.y < bounds.y ||
          seed.y > bounds.y + bounds.height
        ) continue;
        if (hash.hasNearPoint(seed.x, seed.y, dTest)) continue;
        const line = traceWithHash(context, seed, hash, dTest, out.length);
        if (!acceptsLength(line, minLength)) continue;
        out.push(line);
        queue.push(line);
        insertLine(hash, line);
        break;
      }
    }
  }
  return out;
}

function farthestPoint(context: PlacementContext): Streamline[] {
  const sorted = [...context.seeds];
  const accepted: Vec2[] = [];
  const out: Streamline[] = [];
  const hash = makeHash(context);
  const max = context.policy.maxStreamlines ?? Infinity;
  while (sorted.length > 0 && out.length < max) {
    sorted.sort((a, b) => nearestDistance(b, accepted) - nearestDistance(a, accepted));
    const seed = sorted.shift();
    if (!seed) break;
    if (hash.hasNearPoint(seed.x, seed.y, context.policy.dSep)) continue;
    const line = traceWithHash(context, seed, hash, undefined, out.length);
    if (!acceptsLength(line, context.policy.minLength ?? 0)) continue;
    out.push(line);
    accepted.push(...line.points);
    insertLine(hash, line);
  }
  return out;
}

function nearestDistance(point: Vec2, accepted: Vec2[]): number {
  if (accepted.length === 0) return Infinity;
  let best = Infinity;
  for (const other of accepted) best = Math.min(best, Math.hypot(point.x - other.x, point.y - other.y));
  return best;
}

function hierarchical(context: PlacementContext): Streamline[] {
  const levels = Math.max(1, context.policy.hierarchyLevels ?? 3);
  const scale = context.policy.hierarchyScaleFactor ?? 0.5;
  const hash = makeHash(context);
  const out: Streamline[] = [];
  for (let level = 0; level < levels; level++) {
    const dSep = context.policy.dSep / Math.pow(scale, levels - level - 1);
    for (const seed of context.seeds) {
      if (context.policy.maxStreamlines && out.length >= context.policy.maxStreamlines) return out;
      if (hash.hasNearPoint(seed.x, seed.y, dSep)) continue;
      const line = traceWithHash(
        { ...context, policy: { ...context.policy, dSep } },
        seed,
        hash,
        (context.policy.dTest ?? dSep * DEFAULT_DTEST_RATIO),
        out.length,
      );
      if (!acceptsLength(line, context.policy.minLength ?? 0)) continue;
      out.push(line);
      insertLine(hash, line);
    }
  }
  return out;
}

export function placeStreamlines(context: PlacementContext): Streamline[] {
  switch (context.policy.type) {
    case 'acceptAll':
      return acceptAll(context);
    case 'randomReject':
      return randomReject(context);
    case 'occupancyMask':
      return occupancyMask(context);
    case 'longestOfK':
      return longestOfK(context);
    case 'jobardLefer':
      return jobardLefer(context);
    case 'farthestPoint':
      return farthestPoint(context);
    case 'hierarchical':
      return hierarchical(context);
  }
}
