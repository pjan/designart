import type { Vec2 } from '$lib/geometry';
import type { MergePolylinesOptions, PathDuplicatePointPolicy, Polyline } from './types.ts';
import { dist } from './types.ts';

function indexed<T>(items: readonly T[], index: number, label: string): T {
  const item = items[index];
  if (!item) throw new Error(`${label} at index ${index} is missing`);
  return item;
}

export function concatenatePolylines(
  lines: readonly Polyline[],
  options?: { duplicatePointPolicy?: PathDuplicatePointPolicy },
): Polyline {
  if (lines.length === 0) return [];

  const policy = options?.duplicatePointPolicy ?? 'keep';
  const result: Vec2[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = indexed(lines, i, 'polyline');
    if (line.length === 0) continue;

    if (result.length > 0 && policy === 'drop' && line.length > 0) {
      const last = indexed(result, result.length - 1, 'result point');
      const first = indexed(line, 0, 'polyline point');
      if (dist(last, first) < 1e-10) {
        // Skip duplicate junction point
        for (let j = 1; j < line.length; j++) {
          const point = indexed(line, j, 'polyline point');
          result.push({ x: point.x, y: point.y });
        }
        continue;
      }
    }

    for (const p of line) {
      result.push({ x: p.x, y: p.y });
    }
  }

  return result;
}

export function mergeNearbyPolylines(
  lines: readonly Polyline[],
  options: MergePolylinesOptions,
): Polyline[] {
  if (lines.length === 0) return [];

  const { threshold, maxPasses } = options;
  const direction = options.direction ?? 'preserve';
  const allowReverse = direction === 'allowReverse';

  // Work with mutable copies
  let current: Polyline[] = lines.map(line => line.map(p => ({ x: p.x, y: p.y })));

  const passes = maxPasses ?? current.length;

  for (let pass = 0; pass < passes; pass++) {
    let merged = false;
    const used = new Set<number>();
    const result: Polyline[] = [];

    for (let i = 0; i < current.length; i++) {
      if (used.has(i)) continue;

      let chain = [...indexed(current, i, 'polyline')];
      used.add(i);

      // Greedy: keep extending this chain
      let extended = true;
      while (extended) {
        extended = false;
        for (let j = 0; j < current.length; j++) {
          if (used.has(j)) continue;
          const candidate = indexed(current, j, 'polyline');
          if (candidate.length === 0) continue;

          // Single-point polylines: skip merging
          if (chain.length <= 1 || candidate.length <= 1) continue;

          const chainEnd = indexed(chain, chain.length - 1, 'chain point');
          const chainStart = indexed(chain, 0, 'chain point');
          const candStart = indexed(candidate, 0, 'candidate point');
          const candEnd = indexed(candidate, candidate.length - 1, 'candidate point');

          // Try: chain-end → candidate-start (head-to-tail append)
          if (dist(chainEnd, candStart) <= threshold) {
            for (let k = 1; k < candidate.length; k++) {
              const point = indexed(candidate, k, 'candidate point');
              chain.push({ x: point.x, y: point.y });
            }
            used.add(j);
            extended = true;
            merged = true;
            continue;
          }

          // Try: candidate-end → chain-start (prepend candidate)
          if (dist(candEnd, chainStart) <= threshold) {
            const prepended: Vec2[] = [];
            for (let k = 0; k < candidate.length - 1; k++) {
              const point = indexed(candidate, k, 'candidate point');
              prepended.push({ x: point.x, y: point.y });
            }
            chain = [...prepended, ...chain];
            used.add(j);
            extended = true;
            merged = true;
            continue;
          }

          if (allowReverse) {
            // Try: chain-end → candidate-end (reverse candidate, then append)
            if (dist(chainEnd, candEnd) <= threshold) {
              for (let k = candidate.length - 2; k >= 0; k--) {
                const point = indexed(candidate, k, 'candidate point');
                chain.push({ x: point.x, y: point.y });
              }
              used.add(j);
              extended = true;
              merged = true;
              continue;
            }

            // Try: candidate-start → chain-start (reverse candidate, prepend)
            if (dist(candStart, chainStart) <= threshold) {
              const prepended: Vec2[] = [];
              for (let k = candidate.length - 1; k > 0; k--) {
                const point = indexed(candidate, k, 'candidate point');
                prepended.push({ x: point.x, y: point.y });
              }
              chain = [...prepended, ...chain];
              used.add(j);
              extended = true;
              merged = true;
              continue;
            }
          }
        }
      }

      result.push(chain);
    }

    current = result;
    if (!merged) break;
  }

  return current;
}
