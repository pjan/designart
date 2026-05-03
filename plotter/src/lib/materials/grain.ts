import type { Rgba01 } from '$lib/color';
import { clampByte, cloneRgbaBuffer, luminance255, pixelIndex } from './buffer.ts';
import type { FilmGrainOptions, GrainOptions, MaterialRuntime, RgbaBuffer } from './types.ts';

function assertAmount(amount: number): void {
  if (!Number.isFinite(amount) || amount < 0) throw new Error('amount must be a non-negative finite number');
}

export function applyGrain(buffer: RgbaBuffer, options: GrainOptions, runtime: MaterialRuntime): RgbaBuffer {
  assertAmount(options.amount);
  const out = cloneRgbaBuffer(buffer);
  for (let i = 0; i < out.data.length; i += 4) {
    const lum = luminance255(out.data[i] ?? 0, out.data[i + 1] ?? 0, out.data[i + 2] ?? 0) / 255;
    const bias = options.luminanceBias === undefined ? 1 : 1 + (lum - 0.5) * options.luminanceBias;
    const mono = (runtime.rng.next() - 0.5) * options.amount * bias;
    const r = options.monochrome === false ? (runtime.rng.next() - 0.5) * options.amount * bias : mono;
    const g = options.monochrome === false ? (runtime.rng.next() - 0.5) * options.amount * bias : mono;
    const b = options.monochrome === false ? (runtime.rng.next() - 0.5) * options.amount * bias : mono;
    out.data[i] = clampByte((out.data[i] ?? 0) + r);
    out.data[i + 1] = clampByte((out.data[i + 1] ?? 0) + g);
    out.data[i + 2] = clampByte((out.data[i + 2] ?? 0) + b);
  }
  return out;
}

export function applyFilmGrain(buffer: RgbaBuffer, options: FilmGrainOptions, runtime: MaterialRuntime): RgbaBuffer {
  assertAmount(options.amount);
  const out = cloneRgbaBuffer(buffer);
  const blockSize = Math.max(1, Math.floor(options.blockSize ?? 2));
  const clusterAmount = options.clusterAmount ?? 0.4;
  for (let by = 0; by < out.height; by += blockSize) {
    for (let bx = 0; bx < out.width; bx += blockSize) {
      const cluster = (runtime.rng.next() - 0.5) * options.amount;
      for (let y = by; y < Math.min(out.height, by + blockSize); y++) {
        for (let x = bx; x < Math.min(out.width, bx + blockSize); x++) {
          const i = pixelIndex(out, x, y);
          const lum = luminance255(out.data[i] ?? 0, out.data[i + 1] ?? 0, out.data[i + 2] ?? 0);
          const midFactor = 0.4 + (1 - Math.abs(lum - 128) / 128) * 0.6;
          const grain = (cluster + (runtime.rng.next() - 0.5) * options.amount * clusterAmount) * midFactor;
          out.data[i] = clampByte((out.data[i] ?? 0) + grain);
          out.data[i + 1] = clampByte((out.data[i + 1] ?? 0) + grain);
          out.data[i + 2] = clampByte((out.data[i + 2] ?? 0) + grain);
        }
      }
    }
  }
  return out;
}

export function applyLuminanceSpeckle(buffer: RgbaBuffer, options: {
  readonly darkProbability?: number;
  readonly lightProbability?: number;
  readonly amount: number;
}, runtime: MaterialRuntime): RgbaBuffer {
  assertAmount(options.amount);
  const out = cloneRgbaBuffer(buffer);
  const darkP = Math.max(0, options.darkProbability ?? 0.001);
  const lightP = Math.max(0, options.lightProbability ?? 0.001);
  for (let i = 0; i < out.data.length; i += 4) {
    const lum = luminance255(out.data[i] ?? 0, out.data[i + 1] ?? 0, out.data[i + 2] ?? 0) / 255;
    if (runtime.rng.next() < darkP * (1.2 - lum * 0.4)) {
      const delta = runtime.rng.float(0.35, 1) * options.amount;
      out.data[i] = clampByte((out.data[i] ?? 0) - delta);
      out.data[i + 1] = clampByte((out.data[i + 1] ?? 0) - delta);
      out.data[i + 2] = clampByte((out.data[i + 2] ?? 0) - delta);
    } else if (runtime.rng.next() < lightP * (0.8 + lum * 0.4)) {
      const delta = runtime.rng.float(0.35, 1) * options.amount;
      out.data[i] = clampByte((out.data[i] ?? 0) + delta);
      out.data[i + 1] = clampByte((out.data[i + 1] ?? 0) + delta);
      out.data[i + 2] = clampByte((out.data[i + 2] ?? 0) + delta);
    }
  }
  return out;
}

export function applyMezzotint(buffer: RgbaBuffer, options: {
  readonly amount: number;
  readonly darkProbability?: number;
  readonly lightProbability?: number;
}, runtime: MaterialRuntime): RgbaBuffer {
  assertAmount(options.amount);
  const out = cloneRgbaBuffer(buffer);
  const darkP = options.darkProbability ?? 0.15;
  const lightP = options.lightProbability ?? 0.08;
  for (let i = 0; i < out.data.length; i += 4) {
    const lum = luminance255(out.data[i] ?? 0, out.data[i + 1] ?? 0, out.data[i + 2] ?? 0) / 255;
    if (runtime.rng.bool((1 - lum) * darkP)) {
      const delta = runtime.rng.float(0.5, 1) * options.amount;
      out.data[i] = clampByte((out.data[i] ?? 0) - delta);
      out.data[i + 1] = clampByte((out.data[i + 1] ?? 0) - delta);
      out.data[i + 2] = clampByte((out.data[i + 2] ?? 0) - delta);
    } else if (runtime.rng.bool(lum * lightP)) {
      const delta = runtime.rng.float(0.4, 0.9) * options.amount;
      out.data[i] = clampByte((out.data[i] ?? 0) + delta);
      out.data[i + 1] = clampByte((out.data[i + 1] ?? 0) + delta);
      out.data[i + 2] = clampByte((out.data[i + 2] ?? 0) + delta);
    }
  }
  return out;
}

export function bufferAverageRgb(buffer: RgbaBuffer): Rgba01 {
  let r = 0;
  let g = 0;
  let b = 0;
  const count = buffer.width * buffer.height;
  for (let i = 0; i < buffer.data.length; i += 4) {
    r += buffer.data[i] ?? 0;
    g += buffer.data[i + 1] ?? 0;
    b += buffer.data[i + 2] ?? 0;
  }
  return [r / count / 255, g / count / 255, b / count / 255, 1];
}
