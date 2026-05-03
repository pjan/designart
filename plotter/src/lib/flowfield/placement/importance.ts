import { sampleField, type ComputedField } from '../evaluate.ts';
import type { Obstacle } from '../obstacles.ts';
import { angleNormalize, type Rect } from '$lib/geometry';
import { sampleRaster, type RasterScalarFieldData, type ScalarField } from '$lib/scalarfield';

export type ImportanceMapType =
  | 'none'
  | 'densityMap'
  | 'speed'
  | 'inverseSpeed'
  | 'vorticity'
  | 'divergence'
  | 'absDivergence'
  | 'curvature'
  | 'fieldCoherence'
  | 'entropy'
  | 'sdfDistance'
  | 'custom';

export interface RasterImportanceMap {
  values: Float32Array;
  cols: number;
  rows: number;
  bounds: Rect;
  sample(x: number, y: number): number;
}

export interface ImportanceMapConfig {
  type: ImportanceMapType;
  field?: ComputedField;
  scalarField?: ScalarField;
  raster?: RasterScalarFieldData;
  obstacles?: Obstacle[];
  fn?: (x: number, y: number) => number;
  neighbourhoodRadius?: number;
  normalize?: 'minMax' | 'clamp01' | 'none';
  invert?: boolean;
}

function vectorAt(field: ComputedField, x: number, y: number): { u: number; v: number } {
  const sample = sampleField(field, x, y);
  const speed = sample.speed;
  return { u: Math.cos(sample.angle) * speed, v: Math.sin(sample.angle) * speed };
}

function circularVariance(angles: number[]): number {
  if (angles.length === 0) return 0;
  let x = 0;
  let y = 0;
  for (const angle of angles) {
    x += Math.cos(angle);
    y += Math.sin(angle);
  }
  return 1 - Math.hypot(x, y) / angles.length;
}

function angleEntropy(angles: number[], bucketCount = 8): number {
  if (angles.length === 0) return 0;
  const buckets = new Array<number>(bucketCount).fill(0);
  for (const angle of angles) {
    const wrapped = angleNormalize(angle);
    const index = Math.min(bucketCount - 1, Math.floor((wrapped / (Math.PI * 2)) * bucketCount));
    buckets[index] = (buckets[index] ?? 0) + 1;
  }
  let entropy = 0;
  for (const count of buckets) {
    if (count <= 0) continue;
    const p = count / angles.length;
    entropy -= p * Math.log2(p);
  }
  return entropy / Math.log2(bucketCount);
}

function normalizeValues(values: Float32Array, mode: 'minMax' | 'clamp01' | 'none'): void {
  if (mode === 'none') return;
  if (mode === 'clamp01') {
    for (let i = 0; i < values.length; i++) values[i] = Math.max(0, Math.min(1, values[i] ?? 0));
    return;
  }
  let min = Infinity;
  let max = -Infinity;
  for (const value of values) {
    if (!Number.isFinite(value)) continue;
    min = Math.min(min, value);
    max = Math.max(max, value);
  }
  const span = max - min;
  for (let i = 0; i < values.length; i++) {
    const value = values[i] ?? 0;
    values[i] = span > 1e-9 ? (value - min) / span : 0;
  }
}

function makeRaster(values: Float32Array, cols: number, rows: number, bounds: Rect): RasterImportanceMap {
  return {
    values,
    cols,
    rows,
    bounds,
    sample: (x: number, y: number) => {
      const gx = ((x - bounds.x) / bounds.width) * (cols - 1);
      const gy = ((y - bounds.y) / bounds.height) * (rows - 1);
      const x0 = Math.max(0, Math.min(cols - 1, Math.floor(gx)));
      const y0 = Math.max(0, Math.min(rows - 1, Math.floor(gy)));
      const x1 = Math.max(0, Math.min(cols - 1, x0 + 1));
      const y1 = Math.max(0, Math.min(rows - 1, y0 + 1));
      const tx = Math.max(0, Math.min(1, gx - x0));
      const ty = Math.max(0, Math.min(1, gy - y0));
      const v00 = values[x0 + y0 * cols] ?? 0;
      const v10 = values[x1 + y0 * cols] ?? v00;
      const v01 = values[x0 + y1 * cols] ?? v00;
      const v11 = values[x1 + y1 * cols] ?? v10;
      const top = v00 + (v10 - v00) * tx;
      const bottom = v01 + (v11 - v01) * tx;
      return top + (bottom - top) * ty;
    },
  };
}

export function buildImportanceMap(
  config: ImportanceMapConfig,
  bounds: Rect,
  cols: number,
  rows: number,
): RasterImportanceMap {
  const values = new Float32Array(cols * rows);
  const dx = cols > 1 ? bounds.width / (cols - 1) : 1;
  const dy = rows > 1 ? bounds.height / (rows - 1) : 1;
  const delta = config.neighbourhoodRadius ?? Math.max(dx, dy);

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const x = bounds.x + col * dx;
      const y = bounds.y + row * dy;
      let value = 1;
      const field = config.field;
      if (config.type === 'none') {
        value = 1;
      } else if (config.type === 'densityMap') {
        if (config.scalarField) {
          value = config.scalarField.sample(x, y);
        } else if (config.raster) {
          value = sampleRaster(config.raster, x, y);
        } else {
          value = 0;
        }
      } else if (config.type === 'custom') {
        value = config.scalarField?.sample(x, y) ?? config.fn?.(x, y) ?? 0;
      } else if (config.type === 'sdfDistance') {
        let minDist = Infinity;
        for (const obstacle of config.obstacles ?? []) {
          minDist = Math.min(minDist, obstacle.sdf(x, y));
        }
        value = minDist === Infinity ? 1 : Math.max(0, minDist);
      } else if (field) {
        if (config.type === 'speed' || config.type === 'inverseSpeed') {
          value = sampleField(field, x, y).speed;
        } else if (
          config.type === 'vorticity' ||
          config.type === 'divergence' ||
          config.type === 'absDivergence'
        ) {
          const left = vectorAt(field, x - delta, y);
          const right = vectorAt(field, x + delta, y);
          const up = vectorAt(field, x, y - delta);
          const down = vectorAt(field, x, y + delta);
          const duDx = (right.u - left.u) / (2 * delta);
          const dvDy = (down.v - up.v) / (2 * delta);
          const dvDx = (right.v - left.v) / (2 * delta);
          const duDy = (down.u - up.u) / (2 * delta);
          if (config.type === 'vorticity') {
            value = Math.abs(dvDx - duDy);
          } else if (config.type === 'divergence') {
            value = duDx + dvDy;
          } else {
            value = Math.abs(duDx + dvDy);
          }
        } else if (config.type === 'curvature') {
          const c = sampleField(field, x, y).angle;
          const a = sampleField(field, x + delta, y).angle;
          value = Math.abs(Math.sin(a - c));
        } else if (config.type === 'fieldCoherence' || config.type === 'entropy') {
          const angles = [
            sampleField(field, x, y).angle,
            sampleField(field, x + delta, y).angle,
            sampleField(field, x - delta, y).angle,
            sampleField(field, x, y + delta).angle,
            sampleField(field, x, y - delta).angle,
          ];
          value = config.type === 'entropy' ? angleEntropy(angles) : circularVariance(angles);
        }
      } else {
        value = 0;
      }
      values[col + row * cols] = Number.isFinite(value) ? value : 0;
    }
  }

  const normalize = config.normalize ?? (config.type === 'none' ? 'none' : 'minMax');
  normalizeValues(values, normalize);
  if (config.type === 'inverseSpeed') {
    for (let i = 0; i < values.length; i++) values[i] = 1 - (values[i] ?? 0);
  }
  if (config.invert) {
    for (let i = 0; i < values.length; i++) values[i] = 1 - (values[i] ?? 0);
  }
  return makeRaster(values, cols, rows, bounds);
}
