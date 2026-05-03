import { clampByte, cloneRgbaBuffer, createRgbaBuffer, luminance255, pixelIndex } from './buffer.ts';
import type { MaterialDitherKind, MaterialPrintChannel, MaterialRuntime, RgbaBuffer } from './types.ts';

export function applyScanlines(buffer: RgbaBuffer, options: {
  readonly spacing: number;
  readonly darken: number;
  readonly wobble?: number;
}, runtime: MaterialRuntime): RgbaBuffer {
  const out = cloneRgbaBuffer(buffer);
  const spacing = Math.max(1, Math.floor(options.spacing));
  for (let y = 0; y < out.height; y++) {
    if (y % spacing !== 0) continue;
    const rowDarken = options.darken + (runtime.rng.next() - 0.5) * (options.wobble ?? 0);
    for (let x = 0; x < out.width; x++) {
      const i = pixelIndex(out, x, y);
      out.data[i] = clampByte((out.data[i] ?? 0) - rowDarken);
      out.data[i + 1] = clampByte((out.data[i + 1] ?? 0) - rowDarken);
      out.data[i + 2] = clampByte((out.data[i + 2] ?? 0) - rowDarken);
    }
  }
  return out;
}

export function applyRegistrationOffset(buffer: RgbaBuffer, options: {
  readonly red?: { readonly x: number; readonly y: number };
  readonly green?: { readonly x: number; readonly y: number };
  readonly blue?: { readonly x: number; readonly y: number };
}): RgbaBuffer {
  const out = cloneRgbaBuffer(buffer);
  for (let y = 0; y < out.height; y++) {
    for (let x = 0; x < out.width; x++) {
      const i = pixelIndex(out, x, y);
      out.data[i] = sampleChannel(buffer, x + Math.round(options.red?.x ?? 0), y + Math.round(options.red?.y ?? 0), 0);
      out.data[i + 1] = sampleChannel(buffer, x + Math.round(options.green?.x ?? 0), y + Math.round(options.green?.y ?? 0), 1);
      out.data[i + 2] = sampleChannel(buffer, x + Math.round(options.blue?.x ?? 0), y + Math.round(options.blue?.y ?? 0), 2);
    }
  }
  return out;
}

function sampleChannel(buffer: RgbaBuffer, x: number, y: number, channel: number): number {
  const sx = Math.max(0, Math.min(buffer.width - 1, x));
  const sy = Math.max(0, Math.min(buffer.height - 1, y));
  return buffer.data[pixelIndex(buffer, sx, sy) + channel] ?? 0;
}

export function applyHalftone(buffer: RgbaBuffer, options: {
  readonly cellSize: number;
  readonly blend: number;
  readonly angle?: number;
}): RgbaBuffer {
  const cellSize = Math.max(1, Math.floor(options.cellSize));
  const out = cloneRgbaBuffer(buffer);
  for (let cy = 0; cy < out.height; cy += cellSize) {
    for (let cx = 0; cx < out.width; cx += cellSize) {
      let totalLum = 0;
      let count = 0;
      for (let y = cy; y < Math.min(out.height, cy + cellSize); y++) {
        for (let x = cx; x < Math.min(out.width, cx + cellSize); x++) {
          const i = pixelIndex(buffer, x, y);
          totalLum += luminance255(buffer.data[i] ?? 0, buffer.data[i + 1] ?? 0, buffer.data[i + 2] ?? 0);
          count++;
        }
      }
      const dotR = cellSize * 0.5 * (1 - totalLum / Math.max(1, count) / 255);
      const centerX = cx + cellSize * 0.5;
      const centerY = cy + cellSize * 0.5;
      for (let y = cy; y < Math.min(out.height, cy + cellSize); y++) {
        for (let x = cx; x < Math.min(out.width, cx + cellSize); x++) {
          const i = pixelIndex(out, x, y);
          const inside = Math.hypot(x - centerX, y - centerY) < dotR;
          const target = inside ? 0 : 255;
          out.data[i] = clampByte((out.data[i] ?? 0) * (1 - options.blend) + target * options.blend);
          out.data[i + 1] = clampByte((out.data[i + 1] ?? 0) * (1 - options.blend) + target * options.blend);
          out.data[i + 2] = clampByte((out.data[i + 2] ?? 0) * (1 - options.blend) + target * options.blend);
        }
      }
    }
  }
  return out;
}

const BAYER_2 = [0, 2, 3, 1];
const BAYER_4 = [
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5,
];
const BLUE_NOISE_4 = [
  7, 12, 2, 14,
  0, 9, 5, 11,
  13, 3, 15, 6,
  4, 10, 1, 8,
];

export function applyDither(buffer: RgbaBuffer, options: {
  readonly kind: MaterialDitherKind;
  readonly threshold?: number;
  readonly strength?: number;
}): RgbaBuffer {
  if (options.kind === 'floydSteinberg') return applyFloydSteinberg(buffer, options.threshold ?? 0.5);
  const out = cloneRgbaBuffer(buffer);
  const strength = options.strength ?? 1;
  for (let y = 0; y < out.height; y++) {
    for (let x = 0; x < out.width; x++) {
      const i = pixelIndex(out, x, y);
      const lum = luminance255(out.data[i] ?? 0, out.data[i + 1] ?? 0, out.data[i + 2] ?? 0) / 255;
      const threshold = thresholdAt(options.kind, x, y, options.threshold ?? 0.5);
      const value = lum >= threshold ? 255 : 0;
      out.data[i] = clampByte((out.data[i] ?? 0) * (1 - strength) + value * strength);
      out.data[i + 1] = clampByte((out.data[i + 1] ?? 0) * (1 - strength) + value * strength);
      out.data[i + 2] = clampByte((out.data[i + 2] ?? 0) * (1 - strength) + value * strength);
    }
  }
  return out;
}

function thresholdAt(kind: MaterialDitherKind, x: number, y: number, fallback: number): number {
  if (kind === 'threshold') return fallback;
  const matrix = kind === 'bayer2' ? BAYER_2 : kind === 'blueNoise' ? BLUE_NOISE_4 : BAYER_4;
  const size = kind === 'bayer2' ? 2 : 4;
  const value = matrix[(y % size) * size + (x % size)] ?? 0;
  return (value + 0.5) / (size * size);
}

function applyFloydSteinberg(buffer: RgbaBuffer, threshold: number): RgbaBuffer {
  const out = cloneRgbaBuffer(buffer);
  const errors = new Float64Array(out.width * out.height);
  for (let y = 0; y < out.height; y++) {
    for (let x = 0; x < out.width; x++) {
      const i = pixelIndex(out, x, y);
      const idx = y * out.width + x;
      const oldLum = Math.max(0, Math.min(1, luminance255(out.data[i] ?? 0, out.data[i + 1] ?? 0, out.data[i + 2] ?? 0) / 255 + (errors[idx] ?? 0)));
      const newLum = oldLum >= threshold ? 1 : 0;
      const err = oldLum - newLum;
      out.data[i] = out.data[i + 1] = out.data[i + 2] = newLum * 255;
      diffuse(errors, out.width, out.height, x + 1, y, err * 7 / 16);
      diffuse(errors, out.width, out.height, x - 1, y + 1, err * 3 / 16);
      diffuse(errors, out.width, out.height, x, y + 1, err * 5 / 16);
      diffuse(errors, out.width, out.height, x + 1, y + 1, err * 1 / 16);
    }
  }
  return out;
}

function diffuse(errors: Float64Array, width: number, height: number, x: number, y: number, value: number): void {
  if (x < 0 || x >= width || y < 0 || y >= height) return;
  errors[y * width + x] = (errors[y * width + x] ?? 0) + value;
}

export function separateChannels(
  buffer: RgbaBuffer,
  channels: readonly MaterialPrintChannel[],
): Readonly<Partial<Record<MaterialPrintChannel, RgbaBuffer>>> {
  const out: Partial<Record<MaterialPrintChannel, RgbaBuffer>> = {};
  for (const channel of channels) out[channel] = channelBuffer(buffer, channel);
  return out;
}

function channelBuffer(buffer: RgbaBuffer, channel: MaterialPrintChannel): RgbaBuffer {
  const out = createRgbaBuffer(buffer.width, buffer.height, [0, 0, 0, 1]);
  for (let i = 0; i < out.data.length; i += 4) {
    const r = (buffer.data[i] ?? 0) / 255;
    const g = (buffer.data[i + 1] ?? 0) / 255;
    const b = (buffer.data[i + 2] ?? 0) / 255;
    const value = channelValue(channel, r, g, b);
    const byte = clampByte(value * 255);
    out.data[i] = out.data[i + 1] = out.data[i + 2] = byte;
    out.data[i + 3] = buffer.data[i + 3] ?? 255;
  }
  return out;
}

function channelValue(channel: MaterialPrintChannel, r: number, g: number, b: number): number {
  switch (channel) {
    case 'r': return r;
    case 'g': return g;
    case 'b': return b;
    case 'c': return 1 - r;
    case 'm': return 1 - g;
    case 'y': return 1 - b;
    case 'k': return 1 - Math.max(r, g, b);
  }
}
