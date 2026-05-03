import type { GridRect, LayoutRuntime, RecursiveSubdivisionOptions, RectSplit, SplitOrientation, SubdivisionNode } from './types.ts';
import { assertGridRect } from './rect.ts';

function extent(rect: GridRect, orientation: SplitOrientation): number {
  return orientation === 'vertical' ? rect.columns : rect.rows;
}

function makePart(rect: GridRect, orientation: SplitOrientation, offset: number, size: number): GridRect {
  return orientation === 'vertical'
    ? { ...rect, col: rect.col + offset, columns: size }
    : { ...rect, row: rect.row + offset, rows: size };
}

function chooseOrientation(rect: GridRect, options: RecursiveSubdivisionOptions, depth: number, runtime?: LayoutRuntime): SplitOrientation {
  const policy = options.splitPolicy ?? 'longestSide';
  if (policy === 'alternating') return depth % 2 === 0 ? 'vertical' : 'horizontal';
  if (policy === 'random') {
    if (!runtime) throw new Error('random splitPolicy requires runtime');
    return runtime.rng.bool() ? 'vertical' : 'horizontal';
  }
  const longest = rect.columns >= rect.rows ? 'vertical' : 'horizontal';
  const shortest = rect.columns < rect.rows ? 'vertical' : 'horizontal';
  return policy === 'shortestSide' ? shortest : longest;
}

function splitPosition(rect: GridRect, orientation: SplitOrientation, options: RecursiveSubdivisionOptions, runtime?: LayoutRuntime): number {
  const size = extent(rect, orientation);
  const minSize = orientation === 'vertical' ? options.minColumns ?? 1 : options.minRows ?? 1;
  const minAt = minSize;
  const maxAt = size - minSize;
  if (maxAt < minAt) return 0;
  const ratio = options.ratio;
  let value = 0.5;
  if (Array.isArray(ratio)) {
    if (!runtime) throw new Error('ratio range requires runtime');
    value = runtime.rng.float(ratio[0], ratio[1]);
  } else if (typeof ratio === 'number') {
    value = ratio;
  }
  return Math.max(minAt, Math.min(maxAt, Math.round(size * value)));
}

export function splitGridRect(rect: GridRect, orientation: SplitOrientation, at: number): RectSplit {
  assertGridRect(rect);
  const size = extent(rect, orientation);
  if (!Number.isInteger(at) || at <= 0 || at >= size) throw new Error('split position must be inside rect extent');
  return {
    orientation,
    parts: [makePart(rect, orientation, 0, at), makePart(rect, orientation, at, size - at)],
  };
}

export function splitGridRectByRatios(rect: GridRect, orientation: SplitOrientation, ratios: readonly number[]): RectSplit {
  assertGridRect(rect);
  if (ratios.length === 0) throw new Error('ratios must not be empty');
  const total = ratios.reduce((sum, ratio) => {
    if (!Number.isFinite(ratio) || ratio <= 0) throw new Error('ratios must be positive finite numbers');
    return sum + ratio;
  }, 0);
  const size = extent(rect, orientation);
  const parts: GridRect[] = [];
  let offset = 0;
  let allocated = 0;
  for (let i = 0; i < ratios.length; i++) {
    const ratio = ratios[i] ?? 0;
    const remainingParts = ratios.length - i;
    const partSize = i === ratios.length - 1
      ? size - allocated
      : Math.max(1, Math.min(size - allocated - (remainingParts - 1), Math.round((ratio / total) * size)));
    parts.push(makePart(rect, orientation, offset, partSize));
    offset += partSize;
    allocated += partSize;
  }
  return { orientation, parts };
}

export function subdivideGridRect(
  rect: GridRect,
  options: RecursiveSubdivisionOptions,
  runtime?: LayoutRuntime,
): SubdivisionNode {
  assertGridRect(rect);
  if (!Number.isInteger(options.maxDepth) || options.maxDepth < 0) throw new Error('maxDepth must be a non-negative integer');

  function build(current: GridRect, depth: number, id: string): SubdivisionNode {
    if (depth >= options.maxDepth) return { id, rect: { ...current, id }, depth, children: [] };
    const orientation = chooseOrientation(current, options, depth, runtime);
    const at = splitPosition(current, orientation, options, runtime);
    if (at <= 0) return { id, rect: { ...current, id }, depth, children: [] };
    const split = splitGridRect(current, orientation, at);
    const children = split.parts.map((part, index) => build({ ...part, id: `${id}-${index}` }, depth + 1, `${id}-${index}`));
    return { id, rect: { ...current, id }, depth, children };
  }

  return build(rect, 0, rect.id ?? '0');
}

export function flattenSubdivision(node: SubdivisionNode): readonly GridRect[] {
  if (node.children.length === 0) return [node.rect];
  return node.children.flatMap((child) => flattenSubdivision(child));
}
