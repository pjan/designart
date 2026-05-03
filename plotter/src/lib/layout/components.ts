import type {
  ComponentAdjacencyGraph,
  ComponentRef,
  ConnectedComponentsOptions,
  ConnectedComponentsResult,
  GridComponent,
  GridComponentValue,
  GridCoord,
  GridNeighborMode,
  GridOccupancy,
  GridOccupancyValue,
} from './types.ts';
import { occupancyIndex } from './occupancy.ts';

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

function matchesValue(
  grid: GridOccupancy,
  index: number,
  matcher: GridComponentValue,
): boolean {
  const coord = {
    col: grid.originCol + (index % grid.columns),
    row: grid.originRow + Math.floor(index / grid.columns),
  };
  const value = cellValue(grid, index);
  return typeof matcher === 'function' ? matcher(value, coord, index) : value === matcher;
}

function buildComponent(
  grid: GridOccupancy,
  startIndex: number,
  id: number,
  matcher: GridComponentValue,
  options: ConnectedComponentsOptions,
  labels?: Int32Array,
  visited?: Uint8Array,
): GridComponent {
  const mode = options.mode ?? '4';
  const offsets = offsetsForMode(mode);
  const total = grid.columns * grid.rows;
  const queue = new Int32Array(total);
  const localVisited = visited ?? new Uint8Array(total);
  let head = 0;
  let tail = 0;
  queue[tail++] = startIndex;
  localVisited[startIndex] = 1;
  if (labels) labels[startIndex] = id;

  const cells: GridCoord[] = [];
  let minCol = Infinity;
  let maxCol = -Infinity;
  let minRow = Infinity;
  let maxRow = -Infinity;
  let sumCol = 0;
  let sumRow = 0;
  let sawEmpty = false;
  let sawOccupied = false;

  while (head < tail) {
    const index = queue[head++] ?? 0;
    const localCol = index % grid.columns;
    const localRow = Math.floor(index / grid.columns);
    const col = grid.originCol + localCol;
    const row = grid.originRow + localRow;
    const value = cellValue(grid, index);
    if (value === 1) sawOccupied = true;
    else sawEmpty = true;
    cells.push({ col, row });
    sumCol += col;
    sumRow += row;
    minCol = Math.min(minCol, col);
    maxCol = Math.max(maxCol, col);
    minRow = Math.min(minRow, row);
    maxRow = Math.max(maxRow, row);

    for (const [dc, dr] of offsets) {
      const nextCol = localCol + dc;
      const nextRow = localRow + dr;
      if (nextCol < 0 || nextRow < 0 || nextCol >= grid.columns || nextRow >= grid.rows) continue;
      const nextIndex = nextRow * grid.columns + nextCol;
      if (localVisited[nextIndex] === 1 || !matchesValue(grid, nextIndex, matcher)) continue;
      localVisited[nextIndex] = 1;
      if (labels) labels[nextIndex] = id;
      queue[tail++] = nextIndex;
    }
  }

  const area = cells.length;
  const minArea = options.minArea ?? 1;
  const component: GridComponent = {
    id,
    value: sawEmpty && sawOccupied ? 'mixed' : sawOccupied ? 1 : 0,
    cells,
    centroid: {
      col: Math.round(sumCol / area),
      row: Math.round(sumRow / area),
    },
    area,
    included: area >= minArea,
    ...(options.includeBounds === false
      ? {}
      : { bounds: { col: minCol, row: minRow, columns: maxCol - minCol + 1, rows: maxRow - minRow + 1 } }),
  };
  return component;
}

export function floodFillRegion(
  grid: GridOccupancy,
  start: GridCoord,
  options: ConnectedComponentsOptions = {},
): GridComponent | null {
  const startIndex = occupancyIndex(grid, start);
  if (startIndex === null) return null;
  const matcher = options.value ?? cellValue(grid, startIndex);
  if (!matchesValue(grid, startIndex, matcher)) return null;
  return buildComponent(grid, startIndex, 1, matcher, options);
}

export function connectedComponents(
  grid: GridOccupancy,
  options: ConnectedComponentsOptions = {},
): ConnectedComponentsResult {
  const matcher = options.value ?? 1;
  const total = grid.columns * grid.rows;
  const labels = new Int32Array(total);
  labels.fill(-1);
  const visited = new Uint8Array(total);
  const components: GridComponent[] = [];
  const includedComponentIds: number[] = [];

  for (let index = 0; index < total; index++) {
    if (visited[index] === 1 || !matchesValue(grid, index, matcher)) continue;
    const id = components.length + 1;
    const component = buildComponent(grid, index, id, matcher, options, labels, visited);
    components.push(component);
    if (component.included) includedComponentIds.push(id);
  }

  return {
    labels,
    components,
    componentCount: components.length,
    columns: grid.columns,
    rows: grid.rows,
    originCol: grid.originCol,
    originRow: grid.originRow,
    includedComponentIds,
  };
}

export function connectedEmptyComponents(
  grid: GridOccupancy,
  options: Omit<ConnectedComponentsOptions, 'value'> = {},
): ConnectedComponentsResult {
  return connectedComponents(grid, { ...options, value: 0 });
}

export function connectedOccupiedComponents(
  grid: GridOccupancy,
  options: Omit<ConnectedComponentsOptions, 'value'> = {},
): ConnectedComponentsResult {
  return connectedComponents(grid, { ...options, value: 1 });
}

function assertCompatibleResults(results: readonly ConnectedComponentsResult[]): void {
  const first = results[0];
  if (!first) return;
  for (const result of results.slice(1)) {
    if (
      result.columns !== first.columns ||
      result.rows !== first.rows ||
      result.originCol !== first.originCol ||
      result.originRow !== first.originRow
    ) {
      throw new Error('component adjacency results must share dimensions and origin');
    }
  }
}

function refKey(ref: ComponentRef): string {
  return `${ref.resultIndex}:${ref.id}`;
}

function edgeKey(a: ComponentRef, b: ComponentRef): string {
  const ak = refKey(a);
  const bk = refKey(b);
  return ak < bk ? `${ak}|${bk}` : `${bk}|${ak}`;
}

export function componentAdjacencyGraph(
  results: readonly ConnectedComponentsResult[],
): ComponentAdjacencyGraph {
  assertCompatibleResults(results);
  const nodes: ComponentRef[] = [];
  const refsByResult = results.map((result, resultIndex) => {
    const refs = new Map<number, ComponentRef>();
    for (const component of result.components) {
      const ref = { resultIndex, id: component.id, value: component.value };
      refs.set(component.id, ref);
      nodes.push(ref);
    }
    return refs;
  });

  const first = results[0];
  if (!first) return { nodes, edges: [], componentCount: 0 };

  const edges = new Map<string, { a: ComponentRef; b: ComponentRef }>();
  const addEdges = (leftIndex: number, rightIndex: number) => {
    for (let aResultIndex = 0; aResultIndex < results.length; aResultIndex++) {
      const aResult = results[aResultIndex];
      if (!aResult) continue;
      const aId = aResult.labels[leftIndex] ?? -1;
      if (aId < 1) continue;
      const a = refsByResult[aResultIndex]?.get(aId);
      if (!a) continue;
      for (let bResultIndex = 0; bResultIndex < results.length; bResultIndex++) {
        if (aResultIndex === bResultIndex) continue;
        const bResult = results[bResultIndex];
        if (!bResult) continue;
        const bId = bResult.labels[rightIndex] ?? -1;
        if (bId < 1) continue;
        const b = refsByResult[bResultIndex]?.get(bId);
        if (!b) continue;
        const key = edgeKey(a, b);
        edges.set(key, refKey(a) < refKey(b) ? { a, b } : { a: b, b: a });
      }
    }
  };

  for (let row = 0; row < first.rows; row++) {
    for (let col = 0; col < first.columns; col++) {
      const index = row * first.columns + col;
      if (col + 1 < first.columns) addEdges(index, index + 1);
      if (row + 1 < first.rows) addEdges(index, index + first.columns);
    }
  }

  return {
    nodes,
    edges: [...edges.values()],
    componentCount: results.reduce((sum, result) => sum + result.componentCount, 0),
  };
}
