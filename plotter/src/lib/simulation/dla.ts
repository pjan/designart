import type { DlaGrid, DlaGridOptions, DlaNeighborhood, DlaSpawnOptions, DlaStepOptions, DlaStepResult, DlaWalkerBuffer, GridCell, SimulationRuntime } from './types.ts';
import { assertPositiveInteger } from './utils.ts';

type StepDirection = readonly [col: number, row: number];

const DLA_DIRECTIONS_4: readonly StepDirection[] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const DLA_DIRECTIONS_8: readonly StepDirection[] = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

export function createDlaGrid(options: DlaGridOptions): DlaGrid {
  assertPositiveInteger(options.columns, 'columns');
  assertPositiveInteger(options.rows, 'rows');
  const total = options.columns * options.rows;
  const age = new Int32Array(total);
  age.fill(-1);
  return {
    columns: options.columns,
    rows: options.rows,
    occupied: new Uint8Array(total),
    age,
    originCol: options.originCol ?? 0,
    originRow: options.originRow ?? 0,
    occupiedCount: 0,
    generation: 0,
  };
}

function indexFor(grid: DlaGrid, col: number, row: number): number {
  const c = col - grid.originCol;
  const r = row - grid.originRow;
  return c < 0 || r < 0 || c >= grid.columns || r >= grid.rows ? -1 : r * grid.columns + c;
}

function occupy(grid: DlaGrid, col: number, row: number): boolean {
  const index = indexFor(grid, col, row);
  if (index < 0 || grid.occupied[index] === 1) return false;
  grid.occupied[index] = 1;
  grid.age[index] = grid.generation;
  grid.occupiedCount++;
  return true;
}

export function seedDla(grid: DlaGrid, seeds: readonly GridCell[]): void {
  for (const seed of seeds) occupy(grid, seed.col, seed.row);
}

export function seedDlaLine(grid: DlaGrid, a: GridCell, b: GridCell): void {
  const dx = Math.abs(b.col - a.col);
  const dy = -Math.abs(b.row - a.row);
  const sx = a.col < b.col ? 1 : -1;
  const sy = a.row < b.row ? 1 : -1;
  let err = dx + dy;
  let col = a.col;
  let row = a.row;
  while (true) {
    occupy(grid, col, row);
    if (col === b.col && row === b.row) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; col += sx; }
    if (e2 <= dx) { err += dx; row += sy; }
  }
}

export function seedDlaCircle(grid: DlaGrid, center: GridCell, radius: number): void {
  const r = Math.max(0, Math.round(radius));
  for (let a = 0; a < 360; a++) {
    const t = a / 360 * Math.PI * 2;
    occupy(grid, center.col + Math.round(Math.cos(t) * r), center.row + Math.round(Math.sin(t) * r));
  }
}

export function createDlaWalkers(capacity: number): DlaWalkerBuffer {
  assertPositiveInteger(capacity, 'capacity');
  return { capacity, count: 0, col: new Int32Array(capacity), row: new Int32Array(capacity), steps: new Int32Array(capacity), active: new Uint8Array(capacity) };
}

function spawnOne(walkers: DlaWalkerBuffer, grid: DlaGrid, options: DlaSpawnOptions, runtime: SimulationRuntime): boolean {
  let slot = -1;
  for (let index = 0; index < walkers.count; index++) if (walkers.active[index] === 0) { slot = index; break; }
  if (slot < 0 && walkers.count < walkers.capacity) slot = walkers.count++;
  if (slot < 0) return false;
  const center = options.center ?? { col: grid.originCol + Math.floor(grid.columns / 2), row: grid.originRow + Math.floor(grid.rows / 2) };
  if (options.mode === 'edge') {
    const side = runtime.rng.int(0, 3);
    walkers.col[slot] = side < 2 ? runtime.rng.int(grid.originCol, grid.originCol + grid.columns - 1) : (side === 2 ? grid.originCol : grid.originCol + grid.columns - 1);
    walkers.row[slot] = side >= 2 ? runtime.rng.int(grid.originRow, grid.originRow + grid.rows - 1) : (side === 0 ? grid.originRow : grid.originRow + grid.rows - 1);
  } else {
    const radius = options.launchRadius ?? Math.min(grid.columns, grid.rows) * 0.45;
    const angle = runtime.rng.float(0, Math.PI * 2);
    walkers.col[slot] = center.col + Math.round(Math.cos(angle) * radius);
    walkers.row[slot] = center.row + Math.round(Math.sin(angle) * radius);
  }
  walkers.steps[slot] = 0;
  walkers.active[slot] = 1;
  return true;
}

export function spawnDlaWalkers(walkers: DlaWalkerBuffer, grid: DlaGrid, options: DlaSpawnOptions, runtime: SimulationRuntime): number {
  let spawned = 0;
  for (let i = 0; i < options.count; i++) if (spawnOne(walkers, grid, options, runtime)) spawned++;
  return spawned;
}

function hasOccupiedNeighbor(grid: DlaGrid, col: number, row: number, mode: DlaNeighborhood): boolean {
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dc === 0 && dr === 0) continue;
      if (mode === '4' && Math.abs(dc) + Math.abs(dr) !== 1) continue;
      const index = indexFor(grid, col + dc, row + dr);
      if (index >= 0 && grid.occupied[index] === 1) return true;
    }
  }
  return false;
}

export function stepDla(grid: DlaGrid, walkers: DlaWalkerBuffer, options: DlaStepOptions, runtime: SimulationRuntime): DlaStepResult {
  let moved = 0; let stuck = 0; let respawned = 0;
  const mode = options.neighborhood ?? '8';
  const steps = options.walkerStepsPerFrame ?? 1;
  const center = options.spawn?.center ?? { col: grid.originCol + Math.floor(grid.columns / 2), row: grid.originRow + Math.floor(grid.rows / 2) };
  const directions = mode === '4' ? DLA_DIRECTIONS_4 : DLA_DIRECTIONS_8;
  const biasX = options.bias?.x ?? 0;
  const biasY = options.bias?.y ?? 0;
  for (let s = 0; s < steps && stuck < (options.maxStickCount ?? Infinity); s++) {
    for (let index = 0; index < walkers.count && stuck < (options.maxStickCount ?? Infinity); index++) {
      if (walkers.active[index] !== 1) continue;
      const pick = biasedDirection(directions, biasX, biasY, runtime);
      walkers.col[index] = (walkers.col[index] ?? 0) + pick[0];
      walkers.row[index] = (walkers.row[index] ?? 0) + pick[1];
      walkers.steps[index] = (walkers.steps[index] ?? 0) + 1;
      moved++;
      const killRadius = options.killRadius ?? Math.max(grid.columns, grid.rows);
      const walkerCol = walkers.col[index] ?? 0;
      const walkerRow = walkers.row[index] ?? 0;
      if (Math.hypot(walkerCol - center.col, walkerRow - center.row) > killRadius) {
        walkers.active[index] = 0;
        if (options.spawn && spawnOne(walkers, grid, options.spawn, runtime)) respawned++;
        continue;
      }
      if (hasOccupiedNeighbor(grid, walkers.col[index] ?? 0, walkers.row[index] ?? 0, mode) && runtime.rng.next() < (options.stickProbability ?? 1)) {
        if (occupy(grid, walkers.col[index] ?? 0, walkers.row[index] ?? 0)) stuck++;
        walkers.active[index] = 0;
        if (options.spawn) spawnOne(walkers, grid, options.spawn, runtime);
      }
    }
  }
  grid.generation++;
  let active = 0;
  for (let index = 0; index < walkers.count; index++) if (walkers.active[index] === 1) active++;
  return { moved, stuck, respawned, active };
}

function biasedDirection(
  directions: readonly StepDirection[],
  biasX: number,
  biasY: number,
  runtime: SimulationRuntime,
): StepDirection {
  if (Math.abs(biasX) <= 1e-9 && Math.abs(biasY) <= 1e-9) {
    return directions[runtime.rng.int(0, directions.length - 1)] ?? directions[0] ?? [1, 0];
  }
  let total = 0;
  const weights = new Float32Array(directions.length);
  for (let index = 0; index < directions.length; index++) {
    const direction = directions[index] ?? [1, 0];
    const weight = Math.max(0.01, 1 + direction[0] * biasX + direction[1] * biasY);
    weights[index] = weight;
    total += weight;
  }
  let threshold = runtime.rng.next() * total;
  for (let index = 0; index < directions.length; index++) {
    threshold -= weights[index] ?? 0;
    if (threshold <= 0) return directions[index] ?? directions[0] ?? [1, 0];
  }
  return directions[directions.length - 1] ?? directions[0] ?? [1, 0];
}

export function dlaOccupiedCells(grid: DlaGrid): readonly GridCell[] {
  const cells: GridCell[] = [];
  for (let row = 0; row < grid.rows; row++) {
    for (let col = 0; col < grid.columns; col++) {
      if (grid.occupied[row * grid.columns + col] === 1) cells.push({ col: grid.originCol + col, row: grid.originRow + row });
    }
  }
  return cells;
}

export function dlaFrontierCells(grid: DlaGrid, neighborhood: DlaNeighborhood = '8'): readonly GridCell[] {
  const cells: GridCell[] = [];
  for (let row = grid.originRow; row < grid.originRow + grid.rows; row++) {
    for (let col = grid.originCol; col < grid.originCol + grid.columns; col++) {
      const index = indexFor(grid, col, row);
      if (index < 0 || grid.occupied[index] === 1) continue;
      if (hasOccupiedNeighbor(grid, col, row, neighborhood)) cells.push({ col, row });
    }
  }
  return cells;
}
