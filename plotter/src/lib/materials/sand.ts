import type { Vec2 } from '$lib/geometry';
import type { Polyline } from '$lib/paths';
import { buildArcLengthTable, sampleAtDistance } from '$lib/paths';
import type { RandomStream } from '$lib/random';
import { colorToRgba01 } from './buffer.ts';
import type {
  MaterialColor,
  PaintSandOptions,
  RgbaBuffer,
  SandAccumulationBuffer,
  SandDotBatch,
  SandDotOptions,
} from './types.ts';

/**
 * Creates a Float32 RGBA accumulation buffer for sand-dot deposition.
 * Optional background color is stored as premultiplied alpha.
 */
export function createSandBuffer(
  width: number,
  height: number,
  background?: MaterialColor,
): SandAccumulationBuffer {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0) {
    throw new Error('createSandBuffer dimensions must be positive integers');
  }
  const data = new Float32Array(width * height * 4);
  if (background) {
    const [r, g, b, a] = colorToRgba01(background);
    // Store as premultiplied alpha
    const pr = r * a;
    const pg = g * a;
    const pb = b * a;
    for (let i = 0; i < data.length; i += 4) {
      data[i] = pr;
      data[i + 1] = pg;
      data[i + 2] = pb;
      data[i + 3] = a;
    }
  }
  return { width, height, data };
}

/**
 * Samples `count` sand dot positions along a polyline path using arc-length parameterization.
 * Positions are sampled uniformly regardless of path length.
 * `spread` jitters perpendicular to the path. `ordered` sorts by t value.
 */
export function sandDotsAlongPath(
  path: Polyline,
  options: SandDotOptions,
  rng: RandomStream,
): SandDotBatch {
  const count = Math.max(0, options.count);
  const radius = options.radius ?? 1;
  const radiusJitter = options.radiusJitter ?? 0;
  const spread = options.spread ?? 0;
  const alpha = options.alpha ?? 0.01;
  const ordered = options.ordered ?? false;

  const x = new Float32Array(count);
  const y = new Float32Array(count);
  const radii = new Float32Array(count);
  const alphas = new Float32Array(count);

  if (count === 0 || path.length < 2) {
    return { x, y, radius: radii, alpha: alphas, count };
  }

  const table = buildArcLengthTable(path);
  const totalLength = table.totalLength;
  if (totalLength <= 0) {
    return { x, y, radius: radii, alpha: alphas, count };
  }

  // Generate t values
  const tValues = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    tValues[i] = rng.next();
  }

  if (ordered) {
    tValues.sort();
  }

  for (let i = 0; i < count; i++) {
    const t = tValues[i] ?? 0;
    const sample = sampleAtDistance(table, t * totalLength);

    // Compute tangent for perpendicular spread
    let ox = 0;
    let oy = 0;
    if (spread > 0) {
      const segIdx = sample.segmentIndex;
      const a = path[segIdx];
      const b = path[Math.min(segIdx + 1, path.length - 1)];
      if (a && b) {
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len = Math.hypot(dx, dy);
        if (len > 1e-9) {
          const nx = -dy / len;
          const ny = dx / len;
          const perpOffset = rng.float(-spread, spread);
          const tangOffset = rng.float(-spread * 0.3, spread * 0.3);
          ox = nx * perpOffset + (dx / len) * tangOffset;
          oy = ny * perpOffset + (dy / len) * tangOffset;
        }
      }
    }

    x[i] = sample.point.x + ox;
    y[i] = sample.point.y + oy;
    radii[i] = radiusJitter > 0 ? Math.max(0.1, radius + rng.float(-radiusJitter, radiusJitter)) : radius;
    alphas[i] = alpha;
  }

  return { x, y, radius: radii, alpha: alphas, count };
}

/**
 * Deposits sand dots around each provided point.
 * Count per point is implicit from the array length.
 */
export function sandDotsAtPoints(
  points: readonly Vec2[],
  options: Omit<SandDotOptions, 'count'>,
  rng: RandomStream,
): SandDotBatch {
  const count = points.length;
  const radius = options.radius ?? 1;
  const radiusJitter = options.radiusJitter ?? 0;
  const spread = options.spread ?? 0;
  const alpha = options.alpha ?? 0.01;

  const x = new Float32Array(count);
  const y = new Float32Array(count);
  const radii = new Float32Array(count);
  const alphas = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const pt = points[i];
    if (!pt) continue;
    const ox = spread > 0 ? rng.float(-spread, spread) : 0;
    const oy = spread > 0 ? rng.float(-spread, spread) : 0;
    x[i] = pt.x + ox;
    y[i] = pt.y + oy;
    radii[i] = radiusJitter > 0 ? Math.max(0.1, radius + rng.float(-radiusJitter, radiusJitter)) : radius;
    alphas[i] = alpha;
  }

  return { x, y, radius: radii, alpha: alphas, count };
}

/**
 * Mutates the accumulation buffer in place by depositing sand dots.
 * Uses premultiplied alpha compositing on Float32Array.
 *
 * This is the one exception to the materials "clone by default" convention.
 * Cloning 64MB per batch is impractical for sand-dot accumulation.
 *
 * Out-of-bounds dots are silently skipped.
 */
export function paintSandDots(
  buffer: SandAccumulationBuffer,
  dots: SandDotBatch,
  options: PaintSandOptions,
): void {
  const [cr, cg, cb] = colorToRgba01(options.color);
  const baseAlpha = options.alpha ?? 0.01;
  const baseRadius = options.radius;
  const { width, height, data } = buffer;

  for (let i = 0; i < dots.count; i++) {
    const dx = dots.x[i] ?? 0;
    const dy = dots.y[i] ?? 0;
    const dotAlpha = (dots.alpha[i] ?? 0) * baseAlpha;
    const r = baseRadius ?? dots.radius[i] ?? 0;

    if (r <= 0.5) {
      // Single-pixel dot
      const px = Math.round(dx);
      const py = Math.round(dy);
      if (px < 0 || px >= width || py < 0 || py >= height) continue;
      const idx = (py * width + px) * 4;
      // Premultiplied alpha "over" compositing: dst' = src + dst * (1 - src_a)
      const srcR = cr * dotAlpha;
      const srcG = cg * dotAlpha;
      const srcB = cb * dotAlpha;
      const oneMinusSrcA = 1 - dotAlpha;
      data[idx] = (data[idx] ?? 0) * oneMinusSrcA + srcR;
      data[idx + 1] = (data[idx + 1] ?? 0) * oneMinusSrcA + srcG;
      data[idx + 2] = (data[idx + 2] ?? 0) * oneMinusSrcA + srcB;
      data[idx + 3] = (data[idx + 3] ?? 0) * oneMinusSrcA + dotAlpha;
    } else {
      // Multi-pixel dot: scan bounding box
      const ir = Math.ceil(r);
      const x0 = Math.max(0, Math.floor(dx - ir));
      const x1 = Math.min(width - 1, Math.ceil(dx + ir));
      const y0 = Math.max(0, Math.floor(dy - ir));
      const y1 = Math.min(height - 1, Math.ceil(dy + ir));
      const r2 = r * r;

      for (let py = y0; py <= y1; py++) {
        for (let px = x0; px <= x1; px++) {
          const distSq = (px - dx) * (px - dx) + (py - dy) * (py - dy);
          if (distSq > r2) continue;
          // Soft falloff within the dot
          const falloff = 1 - distSq / r2;
          const a = dotAlpha * falloff;
          const idx = (py * width + px) * 4;
          const srcR = cr * a;
          const srcG = cg * a;
          const srcB = cb * a;
          const oneMinusA = 1 - a;
          data[idx] = (data[idx] ?? 0) * oneMinusA + srcR;
          data[idx + 1] = (data[idx + 1] ?? 0) * oneMinusA + srcG;
          data[idx + 2] = (data[idx + 2] ?? 0) * oneMinusA + srcB;
          data[idx + 3] = (data[idx + 3] ?? 0) * oneMinusA + a;
        }
      }
    }
  }
}

/**
 * Converts Float32 accumulation buffer to standard RgbaBuffer (Uint8ClampedArray)
 * with optional gamma correction.
 */
export function sandBufferToRgba(
  buffer: SandAccumulationBuffer,
  gamma?: number,
): RgbaBuffer {
  const { width, height, data } = buffer;
  const out = new Uint8ClampedArray(width * height * 4);
  const g = gamma ?? 1;
  const applyGamma = g !== 1 && g > 0;

  for (let i = 0; i < data.length; i += 4) {
    let a = data[i + 3] ?? 0;
    if (a <= 0) {
      // Fully transparent
      out[i] = 0;
      out[i + 1] = 0;
      out[i + 2] = 0;
      out[i + 3] = 0;
      continue;
    }

    // Un-premultiply alpha
    a = Math.min(1, a);
    let r = (data[i] ?? 0) / a;
    let gr = (data[i + 1] ?? 0) / a;
    let b = (data[i + 2] ?? 0) / a;

    // Apply gamma correction
    if (applyGamma) {
      r = Math.pow(Math.max(0, Math.min(1, r)), 1 / g);
      gr = Math.pow(Math.max(0, Math.min(1, gr)), 1 / g);
      b = Math.pow(Math.max(0, Math.min(1, b)), 1 / g);
    }

    out[i] = Math.round(Math.max(0, Math.min(1, r)) * 255);
    out[i + 1] = Math.round(Math.max(0, Math.min(1, gr)) * 255);
    out[i + 2] = Math.round(Math.max(0, Math.min(1, b)) * 255);
    out[i + 3] = Math.round(a * 255);
  }

  return { width, height, data: out };
}
