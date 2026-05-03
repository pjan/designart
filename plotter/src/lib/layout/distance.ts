import type {
  GridComponentValue,
  GridCoord,
  GridDistanceMap,
  GridDistanceMapOptions,
  GridNeighborMode,
  GridOccupancy,
  GridOccupancyValue,
} from './types.ts';

const OFFSETS_4 = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
] as const;

const OFFSETS_8 = [
  [0, -1],
  [1, -1],
  [1, 0],
  [1, 1],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [-1, -1],
] as const;

function offsetsForMode(mode: GridNeighborMode = '4'): readonly (readonly [number, number])[] {
  return mode === '8' ? OFFSETS_8 : OFFSETS_4;
}

function cellValue(grid: GridOccupancy, index: number): GridOccupancyValue {
  return grid.values[index] === 1 ? 1 : 0;
}

function coordForIndex(grid: GridOccupancy, index: number): GridCoord {
  return {
    col: grid.originCol + (index % grid.columns),
    row: grid.originRow + Math.floor(index / grid.columns),
  };
}

function matches(grid: GridOccupancy, index: number, matcher: GridComponentValue | undefined, fallback: boolean): boolean {
  if (matcher === undefined) return fallback;
  const value = cellValue(grid, index);
  return typeof matcher === 'function' ? matcher(value, coordForIndex(grid, index), index) : value === matcher;
}

export function gridDistanceMap(
  grid: GridOccupancy,
  options: GridDistanceMapOptions = {},
): GridDistanceMap {
  const total = grid.columns * grid.rows;
  const values = new Int32Array(total);
  values.fill(-1);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  for (let index = 0; index < total; index++) {
    const passable = matches(grid, index, options.passableValue, true);
    if (!passable || !matches(grid, index, options.sourceValue ?? 1, false)) continue;
    values[index] = 0;
    queue[tail++] = index;
  }

  const offsets = offsetsForMode(options.mode);
  const maxAllowed = options.maxDistance ?? Infinity;
  let maxDistance = tail === 0 ? -1 : 0;

  while (head < tail) {
    const index = queue[head++] ?? 0;
    const nextDistance = (values[index] ?? -1) + 1;
    if (nextDistance > maxAllowed) continue;
    const localCol = index % grid.columns;
    const localRow = Math.floor(index / grid.columns);
    for (const [dc, dr] of offsets) {
      const col = localCol + dc;
      const row = localRow + dr;
      if (col < 0 || row < 0 || col >= grid.columns || row >= grid.rows) continue;
      const nextIndex = row * grid.columns + col;
      if (values[nextIndex] !== -1 || !matches(grid, nextIndex, options.passableValue, true)) continue;
      values[nextIndex] = nextDistance;
      maxDistance = Math.max(maxDistance, nextDistance);
      queue[tail++] = nextIndex;
    }
  }

  return {
    values,
    columns: grid.columns,
    rows: grid.rows,
    originCol: grid.originCol,
    originRow: grid.originRow,
    maxDistance,
  };
}
