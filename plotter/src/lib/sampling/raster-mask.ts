import type { Rect, Vec2 } from '$lib/geometry';
import type { ScalarField } from '$lib/scalarfield';
import type {
  AttemptsOptions,
  BoundsOptions,
  CountOptions,
  SamplingResult,
  SamplingRuntime,
} from './types.ts';
import { clamp01 } from './types.ts';
import { randomPointInRect } from './rect.ts';

export type RasterMaskStrategy = 'rejection' | 'stratified' | 'cdfInversion';

export interface RasterMaskSource {
  readonly width: number;
  readonly height: number;
  readonly values: Float32Array | Uint8Array | Uint8ClampedArray;
  readonly domain: Rect;
  readonly channel?: number;
  readonly stride?: number;
}

export interface SampleRasterMaskOptions extends BoundsOptions, CountOptions, AttemptsOptions {
  readonly field?: Pick<ScalarField, 'sample'>;
  readonly raster?: RasterMaskSource;
  readonly threshold?: number;
  readonly invert?: boolean;
  readonly normalize?: 'none' | 'clamp01' | 'remap01';
  readonly strategy?: RasterMaskStrategy;
  readonly stratifiedCellSize?: number;
  readonly minAcceptance?: number;
  readonly maxAcceptance?: number;
}

interface RemapStats {
  min: number;
  max: number;
}

interface DensityCell {
  x: number;
  y: number;
  width: number;
  height: number;
  weight: number;
}

const DEFAULT_SCAN_RESOLUTION = 32;

function assertOptions(options: SampleRasterMaskOptions): void {
  if ((options.field == null) === (options.raster == null)) {
    throw new Error('sampleRasterMask requires exactly one of field or raster');
  }
  if (!Number.isFinite(options.count) || options.count < 0) {
    throw new Error('count must be a non-negative finite number');
  }
  if (options.bounds.width <= 0 || options.bounds.height <= 0) {
    throw new Error('bounds must have positive width and height');
  }
  if (options.raster) {
    const stride = options.raster.stride ?? 1;
    const channel = options.raster.channel ?? 0;
    if (options.raster.width <= 0 || options.raster.height <= 0) {
      throw new Error('raster width and height must be positive');
    }
    if (stride <= 0 || channel < 0 || channel >= stride) {
      throw new Error('raster stride and channel must describe a valid channel');
    }
    const requiredLength = (options.raster.width * options.raster.height - 1) * stride + channel + 1;
    if (options.raster.values.length < requiredLength) {
      throw new Error('raster values length is too small for width, height, stride, and channel');
    }
    if (options.raster.domain.width <= 0 || options.raster.domain.height <= 0) {
      throw new Error('raster domain must have positive width and height');
    }
  }
}

function remap(value: number, stats: RemapStats | null): number {
  if (!stats) return value;
  if (Math.abs(stats.max - stats.min) < Number.EPSILON) return 1;
  return (value - stats.min) / (stats.max - stats.min);
}

function rasterValue(raster: RasterMaskSource, point: Vec2): number {
  const { domain } = raster;
  if (
    point.x < domain.x ||
    point.x > domain.x + domain.width ||
    point.y < domain.y ||
    point.y > domain.y + domain.height
  ) {
    return 0;
  }

  const u = (point.x - domain.x) / domain.width;
  const v = (point.y - domain.y) / domain.height;
  const col = Math.min(raster.width - 1, Math.max(0, Math.floor(u * raster.width)));
  const row = Math.min(raster.height - 1, Math.max(0, Math.floor(v * raster.height)));
  const stride = raster.stride ?? 1;
  const channel = raster.channel ?? 0;
  const raw = raster.values[(row * raster.width + col) * stride + channel] ?? 0;

  return raster.values instanceof Uint8Array || raster.values instanceof Uint8ClampedArray
    ? raw / 255
    : raw;
}

function rawValue(options: SampleRasterMaskOptions, point: Vec2): number {
  if (options.field) return options.field.sample(point.x, point.y);
  if (options.raster) return rasterValue(options.raster, point);
  return 0;
}

function computeRemapStats(options: SampleRasterMaskOptions): RemapStats | null {
  if (options.normalize !== 'remap01') return null;

  let min = Infinity;
  let max = -Infinity;

  if (options.raster) {
    const { width, height, domain } = options.raster;
    for (let row = 0; row < height; row++) {
      for (let col = 0; col < width; col++) {
        const point = {
          x: domain.x + ((col + 0.5) / width) * domain.width,
          y: domain.y + ((row + 0.5) / height) * domain.height,
        };
        const value = rawValue(options, point);
        min = Math.min(min, value);
        max = Math.max(max, value);
      }
    }
  } else {
    for (let row = 0; row < DEFAULT_SCAN_RESOLUTION; row++) {
      for (let col = 0; col < DEFAULT_SCAN_RESOLUTION; col++) {
        const point = {
          x: options.bounds.x + ((col + 0.5) / DEFAULT_SCAN_RESOLUTION) * options.bounds.width,
          y: options.bounds.y + ((row + 0.5) / DEFAULT_SCAN_RESOLUTION) * options.bounds.height,
        };
        const value = rawValue(options, point);
        min = Math.min(min, value);
        max = Math.max(max, value);
      }
    }
  }

  return Number.isFinite(min) && Number.isFinite(max) ? { min, max } : { min: 0, max: 0 };
}

function acceptanceAt(options: SampleRasterMaskOptions, point: Vec2, stats: RemapStats | null): number {
  const normalized = (() => {
    const raw = remap(rawValue(options, point), stats);
    if (options.normalize === 'clamp01' || options.normalize === 'remap01') return clamp01(raw);
    return raw;
  })();

  const density = options.invert ? 1 - normalized : normalized;
  if (density <= (options.threshold ?? 0)) return 0;

  const minAcceptance = options.minAcceptance ?? 0;
  const maxAcceptance = options.maxAcceptance ?? 1;
  return clamp01(minAcceptance + density * (maxAcceptance - minAcceptance));
}

function cellDistribution(
  options: SampleRasterMaskOptions,
  stats: RemapStats | null,
  cols: number,
  rows: number,
): { cells: DensityCell[]; totalWeight: number } {
  const cells: DensityCell[] = [];
  let totalWeight = 0;
  const cellWidth = options.bounds.width / cols;
  const cellHeight = options.bounds.height / rows;

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const cell = {
        x: options.bounds.x + col * cellWidth,
        y: options.bounds.y + row * cellHeight,
        width: cellWidth,
        height: cellHeight,
        weight: 0,
      };
      const weight = acceptanceAt(
        options,
        { x: cell.x + cell.width / 2, y: cell.y + cell.height / 2 },
        stats,
      );
      cell.weight = weight;
      totalWeight += weight;
      cells.push(cell);
    }
  }

  return { cells, totalWeight };
}

function sampleInCell(cell: DensityCell, runtime: SamplingRuntime): Vec2 {
  return {
    x: cell.x + runtime.rng.next() * cell.width,
    y: cell.y + runtime.rng.next() * cell.height,
  };
}

function emptyResult(terminatedBy: SamplingResult['terminatedBy']): SamplingResult {
  return { points: [], attempts: 0, rejected: 0, terminatedBy };
}

function sampleRejection(
  options: SampleRasterMaskOptions,
  runtime: SamplingRuntime,
  stats: RemapStats | null,
): SamplingResult {
  const maxAttempts = options.maxAttempts ?? Math.max(1, options.count * 20);
  const points: Vec2[] = [];
  let attempts = 0;
  let rejected = 0;

  while (points.length < options.count && attempts < maxAttempts) {
    attempts++;
    const point = randomPointInRect(options.bounds, runtime.rng);
    const acceptance = acceptanceAt(options, point, stats);
    if (acceptance >= 1 || runtime.rng.next() <= acceptance) {
      points.push(point);
    } else {
      rejected++;
    }
  }

  return {
    points,
    attempts,
    rejected,
    terminatedBy: points.length >= options.count ? 'count' : 'maxAttempts',
  };
}

function buildCdf(cells: DensityCell[]): number[] {
  const cdf: number[] = [];
  let total = 0;
  for (const cell of cells) {
    total += cell.weight;
    cdf.push(total);
  }
  return cdf;
}

function pickCell(cells: DensityCell[], cdf: number[], totalWeight: number, runtime: SamplingRuntime): DensityCell {
  const target = runtime.rng.next() * totalWeight;
  let lo = 0;
  let hi = cdf.length - 1;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if ((cdf[mid] ?? 0) < target) lo = mid + 1;
    else hi = mid;
  }
  const cell = cells[lo];
  if (!cell) throw new Error(`density cell at index ${lo} is missing`);
  return cell;
}

function sampleFromWeightedCells(
  options: SampleRasterMaskOptions,
  runtime: SamplingRuntime,
  stats: RemapStats | null,
  cells: DensityCell[],
  totalWeight: number,
  initialAttempts = 0,
  initialRejected = 0,
): SamplingResult {
  const maxAttempts = options.maxAttempts ?? Math.max(1, options.count * 20);
  const points: Vec2[] = [];
  let attempts = initialAttempts;
  let rejected = initialRejected;
  const cdf = buildCdf(cells);

  while (points.length < options.count && attempts < maxAttempts) {
    attempts++;
    const cell = pickCell(cells, cdf, totalWeight, runtime);
    const point = sampleInCell(cell, runtime);
    const acceptance = acceptanceAt(options, point, stats);
    if (acceptance >= 1 || runtime.rng.next() <= acceptance) {
      points.push(point);
    } else {
      rejected++;
    }
  }

  return {
    points,
    attempts,
    rejected,
    terminatedBy: points.length >= options.count ? 'count' : 'maxAttempts',
  };
}

function sampleCdfInversion(
  options: SampleRasterMaskOptions,
  runtime: SamplingRuntime,
  stats: RemapStats | null,
): SamplingResult {
  const resolution = Math.max(1, Math.ceil(Math.sqrt(Math.max(1, options.count * 4))));
  const { cells, totalWeight } = cellDistribution(options, stats, resolution, resolution);
  if (totalWeight <= 0) return emptyResult('exhausted');
  return sampleFromWeightedCells(options, runtime, stats, cells, totalWeight);
}

function sampleStratified(
  options: SampleRasterMaskOptions,
  runtime: SamplingRuntime,
  stats: RemapStats | null,
): SamplingResult {
  const defaultCellSize = Math.sqrt((options.bounds.width * options.bounds.height) / Math.max(1, options.count)) * 2;
  const cellSize = options.stratifiedCellSize ?? defaultCellSize;
  if (!Number.isFinite(cellSize) || cellSize <= 0) {
    throw new Error('stratifiedCellSize must be a positive finite number');
  }

  const cols = Math.max(1, Math.ceil(options.bounds.width / cellSize));
  const rows = Math.max(1, Math.ceil(options.bounds.height / cellSize));
  const { cells, totalWeight } = cellDistribution(options, stats, cols, rows);
  if (totalWeight <= 0) return emptyResult('exhausted');

  const allocations = cells.map((cell, index) => {
    const exact = (cell.weight / totalWeight) * options.count;
    return { index, count: Math.floor(exact), remainder: exact - Math.floor(exact) };
  });
  let allocated = allocations.reduce((sum, allocation) => sum + allocation.count, 0);
  allocations.sort((a, b) => b.remainder - a.remainder);
  for (const allocation of allocations) {
    if (allocated >= options.count) break;
    allocation.count++;
    allocated++;
  }

  const points: Vec2[] = [];
  let attempts = 0;
  let rejected = 0;
  const maxAttempts = options.maxAttempts ?? Math.max(1, options.count * 20);

  for (const allocation of allocations) {
    const cell = cells[allocation.index];
    if (!cell) continue;
    for (let placed = 0; placed < allocation.count && attempts < maxAttempts; ) {
      attempts++;
      const point = sampleInCell(cell, runtime);
      const acceptance = acceptanceAt(options, point, stats);
      if (acceptance >= 1 || runtime.rng.next() <= acceptance) {
        points.push(point);
        placed++;
      } else {
        rejected++;
      }
      if (points.length >= options.count) break;
    }
    if (points.length >= options.count || attempts >= maxAttempts) break;
  }

  if (points.length < options.count && attempts < maxAttempts) {
    const fallback = sampleFromWeightedCells(
      { ...options, count: options.count - points.length, maxAttempts: maxAttempts - attempts },
      runtime,
      stats,
      cells,
      totalWeight,
    );
    return {
      points: [...points, ...fallback.points],
      attempts: attempts + fallback.attempts,
      rejected: rejected + fallback.rejected,
      terminatedBy: points.length + fallback.points.length >= options.count ? 'count' : fallback.terminatedBy,
    };
  }

  return {
    points,
    attempts,
    rejected,
    terminatedBy: points.length >= options.count ? 'count' : 'maxAttempts',
  };
}

export function sampleRasterMask(
  options: SampleRasterMaskOptions,
  runtime: SamplingRuntime,
): SamplingResult {
  assertOptions(options);
  if (options.count === 0) return emptyResult('count');

  const stats = computeRemapStats(options);
  const strategy = options.strategy ?? 'rejection';

  if (strategy === 'cdfInversion') return sampleCdfInversion(options, runtime, stats);
  if (strategy === 'stratified') return sampleStratified(options, runtime, stats);

  const { totalWeight } = cellDistribution(options, stats, DEFAULT_SCAN_RESOLUTION, DEFAULT_SCAN_RESOLUTION);
  if (totalWeight <= 0) return emptyResult('exhausted');
  return sampleRejection(options, runtime, stats);
}
