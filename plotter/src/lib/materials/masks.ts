import type { AABB, Vec2 } from '$lib/geometry';
import type { ScalarField } from '$lib/scalarfield';
import type { MaskRasterOptions, MaterialMask, RasterMaterialMask } from './types.ts';

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function smooth(kind: 'linear' | 'smoothstep' | 'smootherstep' | 'threshold' | undefined, t: number): number {
  const x = clamp01(t);
  if (kind === 'threshold') return x >= 0.5 ? 1 : 0;
  if (kind === 'smoothstep') return x * x * (3 - 2 * x);
  if (kind === 'smootherstep') return x * x * x * (x * (x * 6 - 15) + 10);
  return x;
}

export function constantMask(value: number): MaterialMask {
  const v = clamp01(value);
  return { kind: 'constant', sample: () => v };
}

export function radialMask(options: {
  center: Vec2;
  radius: number;
  innerRadius?: number;
  invert?: boolean;
  curve?: 'linear' | 'smoothstep' | 'smootherstep';
}): MaterialMask {
  if (!Number.isFinite(options.radius) || options.radius <= 0) throw new Error('radialMask radius must be positive');
  const inner = Math.max(0, options.innerRadius ?? 0);
  return {
    kind: 'radial',
    sample(x, y) {
      const d = Math.hypot(x - options.center.x, y - options.center.y);
      const t = (d - inner) / Math.max(1e-9, options.radius - inner);
      const value = 1 - smooth(options.curve, t);
      return options.invert ? 1 - value : value;
    },
  };
}

export function linearMask(options: {
  from: Vec2;
  to: Vec2;
  curve?: 'linear' | 'smoothstep' | 'smootherstep';
}): MaterialMask {
  const dx = options.to.x - options.from.x;
  const dy = options.to.y - options.from.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq <= 0) throw new Error('linearMask requires distinct points');
  return {
    kind: 'linear',
    sample(x, y) {
      return smooth(options.curve, ((x - options.from.x) * dx + (y - options.from.y) * dy) / lenSq);
    },
  };
}

export function noiseMask(field: ScalarField, options: {
  min?: number;
  max?: number;
  curve?: 'linear' | 'smoothstep' | 'threshold';
} = {}): MaterialMask {
  const min = options.min ?? 0;
  const max = options.max ?? 1;
  return {
    kind: 'noise',
    sample(x, y) {
      return smooth(options.curve, (field.sample(x, y) - min) / Math.max(1e-9, max - min));
    },
  };
}

export function rasterizeMaterialMask(mask: MaterialMask, options: MaskRasterOptions): RasterMaterialMask {
  const values = new Float32Array(options.width * options.height);
  for (let row = 0; row < options.height; row++) {
    const y = options.bounds.minY + (row / Math.max(1, options.height - 1)) * (options.bounds.maxY - options.bounds.minY);
    for (let col = 0; col < options.width; col++) {
      const x = options.bounds.minX + (col / Math.max(1, options.width - 1)) * (options.bounds.maxX - options.bounds.minX);
      values[row * options.width + col] = clamp01(mask.sample(x, y));
    }
  }
  return createRasterMaterialMask(values, options.width, options.height, options.bounds);
}

export function createRasterMaterialMask(
  values: Float32Array,
  width: number,
  height: number,
  bounds: AABB,
): RasterMaterialMask {
  if (values.length !== width * height) throw new Error('raster mask values length does not match dimensions');
  return {
    kind: 'raster',
    width,
    height,
    bounds,
    values,
    sample(x, y) {
      const u = clamp01((x - bounds.minX) / Math.max(1e-9, bounds.maxX - bounds.minX));
      const v = clamp01((y - bounds.minY) / Math.max(1e-9, bounds.maxY - bounds.minY));
      const px = u * (width - 1);
      const py = v * (height - 1);
      const x0 = Math.floor(px);
      const y0 = Math.floor(py);
      const x1 = Math.min(width - 1, x0 + 1);
      const y1 = Math.min(height - 1, y0 + 1);
      const fx = px - x0;
      const fy = py - y0;
      const i00 = values[y0 * width + x0] ?? 0;
      const i10 = values[y0 * width + x1] ?? i00;
      const i01 = values[y1 * width + x0] ?? i00;
      const i11 = values[y1 * width + x1] ?? i10;
      const a = i00 + (i10 - i00) * fx;
      const b = i01 + (i11 - i01) * fx;
      return clamp01(a + (b - a) * fy);
    },
  };
}
