import type { DualHashRandom } from './prng.ts';

const VALUE_NOISE_X_SHIFT_BITS = 4;
const VALUE_NOISE_X_STRIDE = 1 << VALUE_NOISE_X_SHIFT_BITS;
const VALUE_NOISE_Z_SHIFT_BITS = 8;
const VALUE_NOISE_Z_STRIDE = 1 << VALUE_NOISE_Z_SHIFT_BITS;
const VALUE_NOISE_TABLE_MASK = 8190;

function cosineSmooth(value: number): number {
  return 0.5 * (1 - Math.cos(value * Math.PI));
}

function readNoiseTable(table: readonly number[], index: number): number {
  return table[index & VALUE_NOISE_TABLE_MASK] ?? 0;
}

export interface GridMetrics {
  cellSize: number;
  columns: number;
  rows: number;
  marginX: number;
  marginY: number;
  cellWidthPx: number;
  cellHeightPx: number;
}

export interface NoiseStats {
  min: number;
  max: number;
  mean: number;
}

export class ValueNoise3D {
  readonly #table: number[];

  constructor(random: DualHashRandom) {
    this.#table = new Array(VALUE_NOISE_TABLE_MASK + 1);
    for (let tableIndex = 0; tableIndex <= VALUE_NOISE_TABLE_MASK; tableIndex += 1) {
      this.#table[tableIndex] = random.dec();
    }
  }

  sample(sampleX: number, sampleY = 0, sampleZ = 0): number {
    const x = Math.abs(sampleX);
    const y = Math.abs(sampleY);
    const z = Math.abs(sampleZ);
    let floorX = Math.floor(x);
    let floorY = Math.floor(y);
    let floorZ = Math.floor(z);
    let fracX = x - floorX;
    let fracY = y - floorY;
    let fracZ = z - floorZ;
    let total = 0;
    let amplitude = 0.5;

    for (let octaveIndex = 0; octaveIndex < 3; octaveIndex += 1) {
      let tableOffset =
        floorX + (floorY << VALUE_NOISE_X_SHIFT_BITS) + (floorZ << VALUE_NOISE_Z_SHIFT_BITS);
      const blendX = cosineSmooth(fracX);
      const blendY = cosineSmooth(fracY);
      const blendZ = cosineSmooth(fracZ);

      let lowerFront = readNoiseTable(this.#table, tableOffset);
      lowerFront += blendX * (readNoiseTable(this.#table, tableOffset + 1) - lowerFront);
      let upperFront = readNoiseTable(this.#table, tableOffset + VALUE_NOISE_X_STRIDE);
      upperFront +=
        blendX *
        (readNoiseTable(this.#table, tableOffset + VALUE_NOISE_X_STRIDE + 1) - upperFront);
      lowerFront += blendY * (upperFront - lowerFront);

      tableOffset += VALUE_NOISE_Z_STRIDE;
      let lowerBack = readNoiseTable(this.#table, tableOffset);
      lowerBack += blendX * (readNoiseTable(this.#table, tableOffset + 1) - lowerBack);
      let upperBack = readNoiseTable(this.#table, tableOffset + VALUE_NOISE_X_STRIDE);
      upperBack +=
        blendX *
        (readNoiseTable(this.#table, tableOffset + VALUE_NOISE_X_STRIDE + 1) - upperBack);
      lowerBack += blendY * (upperBack - lowerBack);

      lowerFront += blendZ * (lowerBack - lowerFront);
      total += lowerFront * amplitude;
      amplitude *= 0.8;

      floorX <<= 1;
      floorY <<= 1;
      floorZ <<= 1;
      fracX *= 2;
      fracY *= 2;
      fracZ *= 2;

      if (fracX >= 1) {
        floorX += 1;
        fracX -= 1;
      }
      if (fracY >= 1) {
        floorY += 1;
        fracY -= 1;
      }
      if (fracZ >= 1) {
        floorZ += 1;
        fracZ -= 1;
      }
    }

    return total;
  }
}

export function createGridMetrics(width: number, height: number, cellSize: number): GridMetrics {
  const columns = width / cellSize;
  const rows = height / cellSize;
  return {
    cellSize,
    columns,
    rows,
    marginX: (width % cellSize) / 2,
    marginY: (height % cellSize) / 2,
    cellWidthPx: width / columns,
    cellHeightPx: height / rows,
  };
}

export function gridWidthToPx(grid: GridMetrics, cells: number): number {
  return cells * grid.cellWidthPx;
}

export function gridHeightToPx(grid: GridMetrics, cells: number): number {
  return cells * grid.cellHeightPx;
}

export function gridXToPx(grid: GridMetrics, gridX: number): number {
  return gridWidthToPx(grid, gridX) + grid.marginX;
}

export function gridYToPx(grid: GridMetrics, gridY: number): number {
  return gridHeightToPx(grid, gridY) + grid.marginY;
}

export function getNoiseStats(
  noise: ValueNoise3D,
  grid: GridMetrics,
  scale: number,
  zOffset = 0,
  transform: (value: number) => number = (value) => value,
): NoiseStats {
  let total = 0;
  let count = 0;
  let min = Infinity;
  let max = -Infinity;
  for (let gridX = 0; gridX < grid.columns; gridX += 1) {
    for (let gridY = 0; gridY < grid.rows; gridY += 1) {
      const value = transform(
        noise.sample(gridXToPx(grid, gridX) / scale, gridYToPx(grid, gridY) / scale, zOffset),
      );
      total += value;
      count += 1;
      min = Math.min(min, value);
      max = Math.max(max, value);
    }
  }
  return {
    min,
    max,
    mean: total / Math.max(1, count),
  };
}
