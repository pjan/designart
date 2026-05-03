import type { EndcapResult, GridRect, RectRun, SplitOrientation } from './types.ts';
import { gridRectBounds } from './rect.ts';
import { splitGridRectByRatios } from './subdivision.ts';

export function stripRects(options: {
  readonly base: GridRect;
  readonly orientation: SplitOrientation;
  readonly count: number;
}): readonly GridRect[] {
  if (!Number.isInteger(options.count) || options.count <= 0) throw new Error('count must be a positive integer');
  return splitGridRectByRatios(options.base, options.orientation === 'horizontal' ? 'vertical' : 'horizontal', Array(options.count).fill(1)).parts
    .map((rect, index) => ({ ...rect, id: options.base.id ? `${options.base.id}-${index}` : String(index) }));
}

export function mergeRectRun(rects: readonly GridRect[], startIndex: number, count: number): readonly GridRect[] {
  if (!Number.isInteger(startIndex) || !Number.isInteger(count) || startIndex < 0 || count <= 0 || startIndex + count > rects.length) {
    throw new Error('invalid merge range');
  }
  const before = rects.slice(0, startIndex);
  const mergedSource = rects.slice(startIndex, startIndex + count);
  const after = rects.slice(startIndex + count);
  return [...before, { ...gridRectBounds(mergedSource), id: mergedSource[0]?.id, role: mergedSource[0]?.role }, ...after];
}

export function skipRectIndices(rects: readonly GridRect[], indices: readonly number[]): readonly GridRect[] {
  const skip = new Set(indices);
  return rects.filter((_rect, index) => !skip.has(index));
}

export function subdivideStripRect(rects: readonly GridRect[], index: number, parts: number): readonly GridRect[] {
  const target = rects[index];
  if (!target) throw new Error('subdivide index out of range');
  const orientation: SplitOrientation = target.columns >= target.rows ? 'vertical' : 'horizontal';
  const split = splitGridRectByRatios(target, orientation, Array(parts).fill(1)).parts
    .map((rect, partIndex) => ({ ...rect, id: target.id ? `${target.id}-${partIndex}` : `${index}-${partIndex}` }));
  return [...rects.slice(0, index), ...split, ...rects.slice(index + 1)];
}

export function collectAdjacentRuns(rects: readonly GridRect[], orientation: SplitOrientation): readonly RectRun[] {
  const indexed = rects.map((rect, index) => ({ rect, index })).sort((a, b) => (
    orientation === 'horizontal'
      ? a.rect.row - b.rect.row || a.rect.col - b.rect.col
      : a.rect.col - b.rect.col || a.rect.row - b.rect.row
  ));
  const runs: RectRun[] = [];
  let current: { rect: GridRect; index: number }[] = [];
  const flush = () => {
    if (current.length === 0) return;
    runs.push({ indices: current.map((item) => item.index), bounds: gridRectBounds(current.map((item) => item.rect)) });
    current = [];
  };

  for (const item of indexed) {
    const last = current[current.length - 1];
    if (!last) {
      current.push(item);
      continue;
    }
    const adjacent = orientation === 'horizontal'
      ? item.rect.row === last.rect.row && item.rect.rows === last.rect.rows && item.rect.col === last.rect.col + last.rect.columns
      : item.rect.col === last.rect.col && item.rect.columns === last.rect.columns && item.rect.row === last.rect.row + last.rect.rows;
    if (adjacent) current.push(item);
    else {
      flush();
      current.push(item);
    }
  }
  flush();
  return runs;
}

export function processEndcaps(options: {
  readonly rects: readonly GridRect[];
  readonly orientation: SplitOrientation;
  readonly size: number;
  readonly doubleCap?: boolean;
  readonly atStart?: boolean;
}): EndcapResult {
  if (!Number.isInteger(options.size) || options.size <= 0) throw new Error('endcap size must be a positive integer');
  const out: GridRect[] = [];
  const endcapIndices: number[] = [];
  for (const run of collectAdjacentRuns(options.rects, options.orientation)) {
    const bounds = run.bounds;
    const length = options.orientation === 'horizontal' ? bounds.columns : bounds.rows;
    if (options.size * (options.doubleCap ? 2 : 1) >= length) throw new Error('endcap size consumes the full run');
    const addCap = (atStart: boolean) => {
      const cap = options.orientation === 'horizontal'
        ? { ...bounds, col: atStart ? bounds.col : bounds.col + bounds.columns - options.size, columns: options.size, role: 'endcap' }
        : { ...bounds, row: atStart ? bounds.row : bounds.row + bounds.rows - options.size, rows: options.size, role: 'endcap' };
      endcapIndices.push(out.length);
      out.push(cap);
    };
    if (options.doubleCap || options.atStart) addCap(true);
    if (options.doubleCap || !options.atStart) addCap(false);
    const shrinkStart = options.doubleCap || options.atStart ? options.size : 0;
    const shrinkEnd = options.doubleCap || !options.atStart ? options.size : 0;
    out.push(options.orientation === 'horizontal'
      ? { ...bounds, col: bounds.col + shrinkStart, columns: bounds.columns - shrinkStart - shrinkEnd }
      : { ...bounds, row: bounds.row + shrinkStart, rows: bounds.rows - shrinkStart - shrinkEnd });
  }
  return { rects: out, endcapIndices };
}
