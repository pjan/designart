import { clampByte, cloneRgbaBuffer, createRgbaBuffer, luminance255, pixelIndex } from './buffer.ts';
import type { MaterialMask, RgbaBuffer } from './types.ts';

function sourceLum(buffer: RgbaBuffer, x: number, y: number): number {
  const cx = Math.max(0, Math.min(buffer.width - 1, x));
  const cy = Math.max(0, Math.min(buffer.height - 1, y));
  const i = pixelIndex(buffer, cx, cy);
  return luminance255(buffer.data[i] ?? 0, buffer.data[i + 1] ?? 0, buffer.data[i + 2] ?? 0) / 255;
}

export function normalMapFromBuffer(buffer: RgbaBuffer, strength = 1): RgbaBuffer {
  const out = createRgbaBuffer(buffer.width, buffer.height, [0.5, 0.5, 1, 1]);
  for (let y = 0; y < buffer.height; y++) {
    for (let x = 0; x < buffer.width; x++) {
      const gx =
        -sourceLum(buffer, x - 1, y - 1) + sourceLum(buffer, x + 1, y - 1) +
        -2 * sourceLum(buffer, x - 1, y) + 2 * sourceLum(buffer, x + 1, y) +
        -sourceLum(buffer, x - 1, y + 1) + sourceLum(buffer, x + 1, y + 1);
      const gy =
        -sourceLum(buffer, x - 1, y - 1) - 2 * sourceLum(buffer, x, y - 1) - sourceLum(buffer, x + 1, y - 1) +
        sourceLum(buffer, x - 1, y + 1) + 2 * sourceLum(buffer, x, y + 1) + sourceLum(buffer, x + 1, y + 1);
      const nx = -gx * strength;
      const ny = -gy * strength;
      const nz = 1;
      const inv = 1 / Math.max(1e-9, Math.hypot(nx, ny, nz));
      const i = pixelIndex(out, x, y);
      out.data[i] = clampByte((nx * inv * 0.5 + 0.5) * 255);
      out.data[i + 1] = clampByte((ny * inv * 0.5 + 0.5) * 255);
      out.data[i + 2] = clampByte((nz * inv * 0.5 + 0.5) * 255);
      out.data[i + 3] = 255;
    }
  }
  return out;
}

export function applyEmboss(buffer: RgbaBuffer, options: {
  readonly strength: number;
  readonly lightAngle?: number;
  readonly lightElevation?: number;
  readonly mask?: MaterialMask;
}): RgbaBuffer {
  const normals = normalMapFromBuffer(buffer, options.strength);
  const out = cloneRgbaBuffer(buffer);
  const angle = options.lightAngle ?? -Math.PI / 4;
  const elevation = options.lightElevation ?? Math.PI / 4;
  const lx = Math.cos(angle) * Math.cos(elevation);
  const ly = Math.sin(angle) * Math.cos(elevation);
  const lz = Math.sin(elevation);
  for (let y = 0; y < out.height; y++) {
    for (let x = 0; x < out.width; x++) {
      const i = pixelIndex(out, x, y);
      const nx = ((normals.data[i] ?? 128) / 255 - 0.5) * 2;
      const ny = ((normals.data[i + 1] ?? 128) / 255 - 0.5) * 2;
      const nz = ((normals.data[i + 2] ?? 255) / 255 - 0.5) * 2;
      const shade = Math.max(-1, Math.min(1, nx * lx + ny * ly + nz * lz));
      const amount = (shade - 0.5) * options.strength * 48 * (options.mask?.sample(x, y) ?? 1);
      out.data[i] = clampByte((out.data[i] ?? 0) + amount);
      out.data[i + 1] = clampByte((out.data[i + 1] ?? 0) + amount);
      out.data[i + 2] = clampByte((out.data[i + 2] ?? 0) + amount);
    }
  }
  return out;
}

export function applyBokashiGradient(buffer: RgbaBuffer, options: {
  readonly direction: 'horizontal' | 'vertical';
  readonly mask?: MaterialMask;
  readonly strength: number;
  readonly radius: number;
}): RgbaBuffer {
  const radius = Math.max(1, Math.floor(options.radius));
  const out = cloneRgbaBuffer(buffer);
  const horizontal = options.direction === 'horizontal';
  for (let y = 0; y < out.height; y++) {
    for (let x = 0; x < out.width; x++) {
      const axisT = horizontal ? x / Math.max(1, out.width - 1) : y / Math.max(1, out.height - 1);
      const mix = axisT * options.strength * (options.mask?.sample(x, y) ?? 1);
      if (mix <= 0) continue;
      let r = 0;
      let g = 0;
      let b = 0;
      let count = 0;
      for (let k = -radius; k <= radius; k++) {
        const sx = horizontal ? Math.max(0, Math.min(out.width - 1, x + k)) : x;
        const sy = horizontal ? y : Math.max(0, Math.min(out.height - 1, y + k));
        const si = pixelIndex(buffer, sx, sy);
        r += buffer.data[si] ?? 0;
        g += buffer.data[si + 1] ?? 0;
        b += buffer.data[si + 2] ?? 0;
        count++;
      }
      const i = pixelIndex(out, x, y);
      out.data[i] = clampByte((out.data[i] ?? 0) * (1 - mix) + (r / count) * mix);
      out.data[i + 1] = clampByte((out.data[i + 1] ?? 0) * (1 - mix) + (g / count) * mix);
      out.data[i + 2] = clampByte((out.data[i + 2] ?? 0) * (1 - mix) + (b / count) * mix);
    }
  }
  return out;
}
