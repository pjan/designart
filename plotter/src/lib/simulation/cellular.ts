import { CONWAY_LIFE_RULE } from './constants.ts';
import type { CellularGrid, CellularGridOptions, CellularStepOptions, CyclicCellularOptions, GridCell, GridCellSeed, LifeLikeRule, SimulationRuntime, TotalisticRule } from './types.ts';
import { assertPositiveInteger, clamp } from './utils.ts';

export function createCellularGrid(options: CellularGridOptions): CellularGrid {
  assertPositiveInteger(options.columns, 'columns');
  assertPositiveInteger(options.rows, 'rows');
  const current = new Uint8Array(options.columns * options.rows);
  current.fill(options.fill ?? 0);
  return { columns: options.columns, rows: options.rows, current, next: new Uint8Array(current.length), generation: 0 };
}

export function randomizeCellularGrid(grid: CellularGrid, probability: number, runtime: SimulationRuntime): void {
  for (let index = 0; index < grid.current.length; index++) grid.current[index] = runtime.rng.next() < probability ? 1 : 0;
}

export function seedCellularCells(grid: CellularGrid, cells: readonly GridCellSeed[]): void {
  for (const cell of cells) {
    const index = cellIndex(grid, cell.col, cell.row);
    if (index >= 0) grid.current[index] = clamp(Math.floor(cell.value ?? 1), 0, 255);
  }
}

function cellIndex(grid: CellularGrid, col: number, row: number): number {
  if (col < 0 || row < 0 || col >= grid.columns || row >= grid.rows) return -1;
  return row * grid.columns + col;
}

function sample(grid: CellularGrid, col: number, row: number, boundary: CellularStepOptions['boundary']): number {
  if (boundary === 'wrap') {
    const c = ((col % grid.columns) + grid.columns) % grid.columns;
    const r = ((row % grid.rows) + grid.rows) % grid.rows;
    return grid.current[r * grid.columns + c] ?? 0;
  }
  if (boundary === 'clamp') {
    return grid.current[clamp(row, 0, grid.rows - 1) * grid.columns + clamp(col, 0, grid.columns - 1)] ?? 0;
  }
  const index = cellIndex(grid, col, row);
  return index < 0 ? 0 : grid.current[index] ?? 0;
}

function neighborCounts(grid: CellularGrid, col: number, row: number, options: CellularStepOptions): { sum: number; counts: number[] } {
  const radius = Math.max(1, Math.floor(options.radius ?? 1));
  const counts: number[] = [];
  let sum = 0;
  for (let dr = -radius; dr <= radius; dr++) {
    for (let dc = -radius; dc <= radius; dc++) {
      if (dc === 0 && dr === 0) continue;
      if (options.neighborhood === 'vonNeumann' && Math.abs(dc) + Math.abs(dr) > radius) continue;
      const value = sample(grid, col + dc, row + dr, options.boundary ?? 'dead');
      counts[value] = (counts[value] ?? 0) + 1;
      if (value > 0) sum++;
    }
  }
  return { sum, counts };
}

function finish(grid: CellularGrid, swap: boolean | undefined): void {
  if (swap === false) return;
  const current = grid.current;
  grid.current = grid.next;
  grid.next = current;
  grid.generation++;
}

export function stepLifeLike(grid: CellularGrid, rule: LifeLikeRule = CONWAY_LIFE_RULE, options: CellularStepOptions = {}, runtime?: SimulationRuntime): void {
  for (let row = 0; row < grid.rows; row++) {
    for (let col = 0; col < grid.columns; col++) {
      const index = row * grid.columns + col;
      const alive = (grid.current[index] ?? 0) > 0;
      const { sum } = neighborCounts(grid, col, row, { neighborhood: 'moore', ...options });
      let next = alive ? rule.survive.includes(sum) : rule.birth.includes(sum);
      if (!alive && next && options.birthProbability !== undefined) {
        if (!runtime) throw new Error('probabilistic CA requires runtime');
        next = runtime.rng.next() < options.birthProbability;
      }
      if (alive && next && options.surviveProbability !== undefined) {
        if (!runtime) throw new Error('probabilistic CA requires runtime');
        next = runtime.rng.next() < options.surviveProbability;
      }
      grid.next[index] = next ? 1 : 0;
    }
  }
  finish(grid, options.swap);
}

export function stepTotalistic(grid: CellularGrid, rule: TotalisticRule, options: CellularStepOptions = {}): void {
  for (let row = 0; row < grid.rows; row++) {
    for (let col = 0; col < grid.columns; col++) {
      const index = row * grid.columns + col;
      const { sum, counts } = neighborCounts(grid, col, row, { neighborhood: rule.neighborhood, ...options });
      grid.next[index] = clamp(Math.floor(rule.nextState(grid.current[index] ?? 0, sum, counts)), 0, rule.states - 1);
    }
  }
  finish(grid, options.swap);
}

export function stepCyclicCellularAutomata(grid: CellularGrid, options: CyclicCellularOptions): void {
  for (let row = 0; row < grid.rows; row++) {
    for (let col = 0; col < grid.columns; col++) {
      const index = row * grid.columns + col;
      const current = grid.current[index] ?? 0;
      const target = (current + 1) % options.states;
      const { counts } = neighborCounts(grid, col, row, options);
      grid.next[index] = (counts[target] ?? 0) >= options.threshold ? target : current;
    }
  }
  finish(grid, options.swap);
}

export function cellularAliveCells(grid: CellularGrid, value = 1): readonly GridCell[] {
  const cells: GridCell[] = [];
  for (let row = 0; row < grid.rows; row++) {
    for (let col = 0; col < grid.columns; col++) {
      if (grid.current[row * grid.columns + col] === value) cells.push({ col, row });
    }
  }
  return cells;
}
