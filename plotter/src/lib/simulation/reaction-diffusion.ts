import { clamp } from './utils.ts';
import type { GrayScottGrid, GrayScottGridOptions, GrayScottNoiseSeedOptions, GrayScottParams, GrayScottScalarMode, GrayScottSeedPatch, GrayScottStepOptions, SimulationRuntime } from './types.ts';

export function createGrayScottGrid(options: GrayScottGridOptions): GrayScottGrid {
  const total = options.columns * options.rows;
  const a = new Float32Array(total);
  const b = new Float32Array(total);
  a.fill(options.fillA ?? 1);
  b.fill(options.fillB ?? 0);
  return { columns: options.columns, rows: options.rows, a, b, nextA: new Float32Array(total), nextB: new Float32Array(total), generation: 0 };
}

export function seedGrayScottPatch(grid: GrayScottGrid, patch: GrayScottSeedPatch): void {
  for (let row = patch.y; row < patch.y + patch.height; row++) {
    for (let col = patch.x; col < patch.x + patch.width; col++) {
      if (col < 0 || row < 0 || col >= grid.columns || row >= grid.rows) continue;
      const index = row * grid.columns + col;
      grid.a[index] = patch.a ?? grid.a[index] ?? 1;
      grid.b[index] = patch.b ?? 1;
    }
  }
}

export function seedGrayScottNoise(grid: GrayScottGrid, options: GrayScottNoiseSeedOptions, runtime: SimulationRuntime): void {
  for (let index = 0; index < grid.a.length; index++) {
    if (runtime.rng.next() >= options.probability) continue;
    const range = options.bRange ?? [0, 1];
    grid.b[index] = runtime.rng.float(range[0], range[1]);
  }
}

function sample(values: Float32Array, grid: GrayScottGrid, col: number, row: number, boundary: 'clamp' | 'wrap'): number {
  let c = col;
  let r = row;
  if (boundary === 'wrap') {
    c = ((c % grid.columns) + grid.columns) % grid.columns;
    r = ((r % grid.rows) + grid.rows) % grid.rows;
  } else {
    c = clamp(c, 0, grid.columns - 1);
    r = clamp(r, 0, grid.rows - 1);
  }
  return values[r * grid.columns + c] ?? 0;
}

function laplace(values: Float32Array, grid: GrayScottGrid, col: number, row: number, boundary: 'clamp' | 'wrap'): number {
  return (
    sample(values, grid, col, row, boundary) * -1 +
    (sample(values, grid, col - 1, row, boundary) + sample(values, grid, col + 1, row, boundary) + sample(values, grid, col, row - 1, boundary) + sample(values, grid, col, row + 1, boundary)) * 0.2 +
    (sample(values, grid, col - 1, row - 1, boundary) + sample(values, grid, col + 1, row - 1, boundary) + sample(values, grid, col - 1, row + 1, boundary) + sample(values, grid, col + 1, row + 1, boundary)) * 0.05
  );
}

export function stepGrayScott(grid: GrayScottGrid, params: GrayScottParams, options: GrayScottStepOptions = {}): void {
  const iterations = options.iterations ?? 1;
  for (let iteration = 0; iteration < iterations; iteration++) {
    for (let row = 0; row < grid.rows; row++) {
      for (let col = 0; col < grid.columns; col++) {
        const index = row * grid.columns + col;
        const a = grid.a[index] ?? 1;
        const b = grid.b[index] ?? 0;
        const feed = params.feedMap?.[index] ?? params.feed;
        const kill = params.killMap?.[index] ?? params.kill;
        const reaction = a * b * b;
        grid.nextA[index] = clamp(a + (params.diffusionA * laplace(grid.a, grid, col, row, options.boundary ?? 'clamp') - reaction + feed * (1 - a)) * params.dt, 0, 1);
        grid.nextB[index] = clamp(b + (params.diffusionB * laplace(grid.b, grid, col, row, options.boundary ?? 'clamp') + reaction - (kill + feed) * b) * params.dt, 0, 1);
      }
    }
    if (options.swap !== false) {
      const a = grid.a; const b = grid.b;
      grid.a = grid.nextA; grid.b = grid.nextB;
      grid.nextA = a; grid.nextB = b;
    }
    grid.generation++;
  }
}

export function grayScottScalar(grid: GrayScottGrid, mode: GrayScottScalarMode = 'b'): Float32Array {
  const values = new Float32Array(grid.a.length);
  for (let index = 0; index < values.length; index++) {
    const a = grid.a[index] ?? 0;
    const b = grid.b[index] ?? 0;
    values[index] = mode === 'a' ? a : mode === 'difference' ? Math.abs(a - b) : mode === 'bMinusA' ? b - a : b;
  }
  return values;
}
