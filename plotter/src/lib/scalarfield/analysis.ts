import type { Rect } from '$lib/geometry';
import type {
  ScalarDerivativeSample,
  ScalarField,
  ScalarFieldMetadata,
  ScalarFieldStats,
  ScalarGradient,
  ScalarSampler,
  StatsOptions,
} from './types.ts';

export interface GridLike {
  columns: number;
  rows: number;
  cellWidthPx?: number;
  cellHeightPx?: number;
  cellSize?: number;
  marginX?: number;
  marginY?: number;
}

export interface NoiseLike {
  sample(x: number, y?: number, z?: number): number;
}

function percentile(sorted: readonly number[], p: number): number {
  if (sorted.length === 0) return 0;
  const clamped = Math.max(0, Math.min(100, p));
  const index = (clamped / 100) * (sorted.length - 1);
  const lo = Math.floor(index);
  const hi = Math.ceil(index);
  const loValue = sorted[lo] ?? 0;
  const hiValue = sorted[hi] ?? loValue;
  return loValue + (hiValue - loValue) * (index - lo);
}

function statsFromValues(values: readonly number[], percentiles?: readonly number[]): ScalarFieldStats {
  let total = 0;
  let min = Infinity;
  let max = -Infinity;
  for (const value of values) {
    total += value;
    min = Math.min(min, value);
    max = Math.max(max, value);
  }

  const count = values.length;
  const mean = count > 0 ? total / count : 0;
  let varianceTotal = 0;
  for (const value of values) {
    const delta = value - mean;
    varianceTotal += delta * delta;
  }
  const variance = count > 0 ? varianceTotal / count : 0;
  const result: ScalarFieldStats = {
    min: count > 0 ? min : 0,
    max: count > 0 ? max : 0,
    mean,
    variance,
    stdDev: Math.sqrt(variance),
    count,
  };

  if (percentiles && percentiles.length > 0) {
    const sorted = [...values].sort((a, b) => a - b);
    result.percentiles = Object.fromEntries(
      percentiles.map((p) => [p, percentile(sorted, p)]),
    );
  }

  return result;
}

export function computeScalarFieldStats(
  field: ScalarField,
  domain: Rect,
  columns: number,
  rows: number,
  options: StatsOptions = {},
): ScalarFieldStats {
  const safeColumns = Math.max(1, Math.floor(columns));
  const safeRows = Math.max(1, Math.floor(rows));
  const values: number[] = [];
  values.length = safeColumns * safeRows;

  let index = 0;
  for (let row = 0; row < safeRows; row += 1) {
    const y = safeRows === 1
      ? domain.y + domain.height * 0.5
      : domain.y + (row / (safeRows - 1)) * domain.height;
    for (let col = 0; col < safeColumns; col += 1) {
      const x = safeColumns === 1
        ? domain.x + domain.width * 0.5
        : domain.x + (col / (safeColumns - 1)) * domain.width;
      const raw = field.sample(x, y, 0);
      values[index] = options.transform ? options.transform(raw) : raw;
      index += 1;
    }
  }

  return statsFromValues(values, options.percentiles);
}

export function normalizeByStats(field: ScalarField, stats: ScalarFieldStats): ScalarField {
  const span = stats.max - stats.min;
  return {
    sample: span === 0
      ? () => 0
      : (x, y, z) => (field.sample(x, y, z) - stats.min) / span,
    metadata: {
      ...field.metadata,
      rangeKind: 'unit',
      range: { min: 0, max: 1 },
    },
    domain: field.domain,
  };
}

export function sampleGradient(
  field: ScalarField,
  x: number,
  y: number,
  epsilon = 1,
): ScalarGradient {
  const e = Math.max(Number.EPSILON, Math.abs(epsilon));
  return {
    x: (field.sample(x + e, y, 0) - field.sample(x - e, y, 0)) / (2 * e),
    y: (field.sample(x, y + e, 0) - field.sample(x, y - e, 0)) / (2 * e),
  };
}

export function sampleLaplacian(
  field: ScalarField,
  x: number,
  y: number,
  epsilon = 1,
): number {
  const e = Math.max(Number.EPSILON, Math.abs(epsilon));
  const center = field.sample(x, y, 0);
  return (
    field.sample(x + e, y, 0) +
    field.sample(x - e, y, 0) +
    field.sample(x, y + e, 0) +
    field.sample(x, y - e, 0) -
    4 * center
  ) / (e * e);
}

export function sampleDerivatives(
  field: ScalarField,
  x: number,
  y: number,
  epsilon = 1,
): ScalarDerivativeSample {
  const gradient = sampleGradient(field, x, y, epsilon);
  return {
    value: field.sample(x, y, 0),
    gradient,
    gradientMagnitude: Math.sqrt(gradient.x * gradient.x + gradient.y * gradient.y),
    laplacian: sampleLaplacian(field, x, y, epsilon),
  };
}

function gridXToPx(grid: GridLike, gridX: number): number {
  return (grid.marginX ?? 0) + gridX * (grid.cellWidthPx ?? grid.cellSize ?? 1);
}

function gridYToPx(grid: GridLike, gridY: number): number {
  return (grid.marginY ?? 0) + gridY * (grid.cellHeightPx ?? grid.cellSize ?? 1);
}

export function getNoiseStats(
  noise: NoiseLike,
  grid: GridLike,
  scale: number,
  zOffset = 0,
  transform: (value: number) => number = (value) => value,
): Pick<ScalarFieldStats, 'min' | 'max' | 'mean'> {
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

export function getNoiseStatsOverArea(
  noise: NoiseLike,
  width: number,
  height: number,
  scale: number,
  zOffset = 0,
  transform: (value: number) => number = (value) => value,
): Pick<ScalarFieldStats, 'min' | 'max' | 'mean'> {
  const columns = Math.ceil(width / scale);
  const rows = Math.ceil(height / scale);
  let total = 0;
  let count = 0;
  let min = Infinity;
  let max = -Infinity;
  for (let col = 0; col < columns; col += 1) {
    for (let row = 0; row < rows; row += 1) {
      const value = transform(noise.sample(col, row, zOffset));
      total += value;
      count += 1;
      min = Math.min(min, value);
      max = Math.max(max, value);
    }
  }
  return { min, max, mean: total / Math.max(1, count) };
}

export function scalarFieldFromSampler(
  sample: ScalarSampler,
  metadata: Partial<ScalarFieldMetadata> | string = {},
  domain?: Rect,
): ScalarField {
  const metadataOverrides = typeof metadata === 'string' ? { label: metadata } : metadata;
  return {
    sample,
    metadata: {
      kind: 'formula',
      rangeKind: 'unknown',
      ...metadataOverrides,
    },
    domain,
  };
}
