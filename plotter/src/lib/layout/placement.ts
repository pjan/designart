import type { GridCoord, GridOccupancy, GridRect, LayoutRuntime, RectPlacementOptions, RectPlacementResult, RectSizeChoice } from './types.ts';
import { cloneGridOccupancy, gridRectAvailable, markGridRect } from './occupancy.ts';

function validSizes(options: RectPlacementOptions): readonly RectSizeChoice[] {
  return options.sizes.filter((size) => {
    if (size.columns <= 0 || size.rows <= 0) return false;
    const ratio = size.columns / size.rows;
    const aspect = options.requireAspect ?? 'any';
    if (aspect === 'any') return true;
    if (aspect === 'square') return Math.abs(ratio - 1) <= 1e-9;
    if (aspect === 'double') return Math.abs(ratio - 2) <= 1e-9;
    if (aspect === 'half') return Math.abs(ratio - 0.5) <= 1e-9;
    return aspect.some((target) => Math.abs(ratio - target) <= 1e-6);
  });
}

function allCandidates(grid: GridOccupancy, sizes: readonly RectSizeChoice[]): readonly GridRect[] {
  const candidates: GridRect[] = [];
  for (let row = grid.originRow; row < grid.originRow + grid.rows; row++) {
    for (let col = grid.originCol; col < grid.originCol + grid.columns; col++) {
      for (const size of sizes) {
        candidates.push({ col, row, columns: size.columns, rows: size.rows });
      }
    }
  }
  return candidates;
}

function chooseSize(sizes: readonly RectSizeChoice[], runtime: LayoutRuntime): RectSizeChoice {
  return runtime.rng.weighted(sizes.map((size) => ({ value: size, weight: size.weight ?? 1 })));
}

function acceptRect(state: { occupancy: GridOccupancy; rects: GridRect[] }, rect: GridRect): void {
  state.rects.push({ ...rect, id: String(state.rects.length) });
  state.occupancy = markGridRect(state.occupancy, rect, 1);
}

function result(
  rects: readonly GridRect[],
  occupancy: GridOccupancy,
  attempts: number,
  rejected: number,
  count: number,
  noSpace: boolean,
): RectPlacementResult {
  return {
    rects,
    occupancy,
    attempts,
    accepted: rects.length,
    rejected,
    terminatedBy: rects.length >= count ? 'count' : noSpace ? 'noSpace' : 'maxAttempts',
  };
}

function scanPlace(options: RectPlacementOptions, sizes: readonly RectSizeChoice[]): RectPlacementResult {
  const count = options.count ?? 1;
  const state = { occupancy: cloneGridOccupancy(options.occupancy), rects: [] as GridRect[] };
  let attempts = 0;
  let rejected = 0;
  for (const candidate of allCandidates(options.occupancy, sizes)) {
    if (state.rects.length >= count) break;
    attempts++;
    if (gridRectAvailable(state.occupancy, candidate)) acceptRect(state, candidate);
    else rejected++;
  }
  return result(state.rects, state.occupancy, attempts, rejected, count, state.rects.length < count);
}

function randomizedPlace(options: RectPlacementOptions, sizes: readonly RectSizeChoice[], runtime: LayoutRuntime): RectPlacementResult {
  const count = options.count ?? 1;
  const maxAttempts = options.maxAttempts ?? count * 100;
  const mode = options.mode ?? 'scan';
  const state = { occupancy: cloneGridOccupancy(options.occupancy), rects: [] as GridRect[] };
  let attempts = 0;
  let rejected = 0;
  const baseCandidates = allCandidates(options.occupancy, sizes);
  const candidates = mode === 'shuffledScan' ? runtime.rng.shuffle(baseCandidates) : baseCandidates;

  while (state.rects.length < count && attempts < maxAttempts) {
    let candidate: GridRect;
    if (mode === 'shuffledScan') {
      const picked = candidates[attempts % candidates.length];
      if (!picked) break;
      candidate = picked;
    } else if (mode === 'bestCandidate') {
      const tries = Array.from({ length: Math.min(8, candidates.length) }, () => randomCandidate(options.occupancy, chooseSize(sizes, runtime), runtime.rng));
      candidate = tries.sort((a, b) => scoreCandidate(state.occupancy, b) - scoreCandidate(state.occupancy, a))[0] ?? tries[0] ?? { col: 0, row: 0, columns: 1, rows: 1 };
    } else {
      candidate = randomCandidate(options.occupancy, chooseSize(sizes, runtime), runtime.rng);
    }
    attempts++;
    if (gridRectAvailable(state.occupancy, candidate)) acceptRect(state, candidate);
    else rejected++;
  }
  return result(state.rects, state.occupancy, attempts, rejected, count, false);
}

function randomCandidate(grid: GridOccupancy, size: RectSizeChoice, rng: LayoutRuntime['rng']): GridRect {
  return {
    col: rng.int(grid.originCol, grid.originCol + grid.columns - size.columns),
    row: rng.int(grid.originRow, grid.originRow + grid.rows - size.rows),
    columns: size.columns,
    rows: size.rows,
  };
}

function scoreCandidate(grid: GridOccupancy, rect: GridRect): number {
  if (!gridRectAvailable(grid, rect)) return -Infinity;
  const center: GridCoord = { col: rect.col + rect.columns / 2, row: rect.row + rect.rows / 2 };
  const gridCenter = { col: grid.originCol + grid.columns / 2, row: grid.originRow + grid.rows / 2 };
  return -Math.hypot(center.col - gridCenter.col, center.row - gridCenter.row);
}

function skylinePlace(options: RectPlacementOptions, sizes: readonly RectSizeChoice[]): RectPlacementResult {
  const count = options.count ?? 1;
  const state = { occupancy: cloneGridOccupancy(options.occupancy), rects: [] as GridRect[] };
  const sorted = [...sizes].sort((a, b) => b.rows - a.rows || b.columns - a.columns);
  let attempts = 0;
  let rejected = 0;
  let shelfY = options.occupancy.originRow;
  let shelfX = options.occupancy.originCol;
  let shelfHeight = 0;
  let sizeIndex = 0;

  while (state.rects.length < count && shelfY < options.occupancy.originRow + options.occupancy.rows) {
    const size = sorted[sizeIndex % sorted.length];
    sizeIndex++;
    if (!size) break;
    if (shelfX + size.columns > options.occupancy.originCol + options.occupancy.columns) {
      shelfX = options.occupancy.originCol;
      shelfY += Math.max(1, shelfHeight);
      shelfHeight = 0;
    }
    const rect = { col: shelfX, row: shelfY, columns: size.columns, rows: size.rows };
    attempts++;
    if (rect.row + rect.rows <= options.occupancy.originRow + options.occupancy.rows && gridRectAvailable(state.occupancy, rect)) {
      acceptRect(state, rect);
      shelfX += size.columns;
      shelfHeight = Math.max(shelfHeight, size.rows);
    } else {
      rejected++;
      shelfX += 1;
    }
  }
  return result(state.rects, state.occupancy, attempts, rejected, count, state.rects.length < count);
}

export function placeGridRects(options: RectPlacementOptions, runtime?: LayoutRuntime): RectPlacementResult {
  const sizes = validSizes(options);
  if (sizes.length === 0) throw new Error('placeGridRects requires at least one valid size');
  const mode = options.mode ?? 'scan';
  if (mode === 'scan') return scanPlace(options, sizes);
  if (mode === 'skyline') return skylinePlace(options, sizes);
  if (!runtime) throw new Error(`${mode} placement requires runtime`);
  return randomizedPlace({ ...options, mode }, sizes, runtime);
}
