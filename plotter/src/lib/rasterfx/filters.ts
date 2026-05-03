import { assertRgbaBuffer, clampByte, cloneRgbaBuffer, luminance255, pixelIndex } from './buffer.ts';
import { sampleRgba } from './sample.ts';
import type { BlurApproxOptions, ErosionWearOptions, MorphologyOptions, RgbaBuffer } from './types.ts';

export function applyBlurApprox(buffer: RgbaBuffer, options: BlurApproxOptions): RgbaBuffer {
  assertRgbaBuffer(buffer);
  const radius = Math.max(0, Math.floor(options.radius));
  if (radius === 0) return cloneRgbaBuffer(buffer);
  const passes = Math.max(1, Math.floor(options.passes ?? 1));
  let current = cloneRgbaBuffer(buffer);
  for (let pass = 0; pass < passes; pass++) {
    current = blurVertical(blurHorizontal(current, radius, options.edge ?? 'clamp'), radius, options.edge ?? 'clamp');
  }
  return current;
}

export function applyMorphology(buffer: RgbaBuffer, options: MorphologyOptions): RgbaBuffer {
  assertRgbaBuffer(buffer);
  const radius = Math.floor(options.radius);
  if (radius < 1) throw new Error('morphology radius must be >= 1');
  switch (options.operation) {
    case 'erode':
      return morphologyPass(buffer, options, 'erode');
    case 'dilate':
      return morphologyPass(buffer, options, 'dilate');
    case 'open':
      return morphologyPass(morphologyPass(buffer, options, 'erode'), options, 'dilate');
    case 'close':
      return morphologyPass(morphologyPass(buffer, options, 'dilate'), options, 'erode');
  }
}

export function applyErosionWear(buffer: RgbaBuffer, options: ErosionWearOptions): RgbaBuffer {
  assertRgbaBuffer(buffer);
  const out = cloneRgbaBuffer(buffer);
  const affect = options.affect ?? 'alpha';
  const fade = options.fade ?? 0;
  for (let y = 0; y < out.height; y++) {
    for (let x = 0; x < out.width; x++) {
      const value = options.field(x, y);
      if (value <= options.threshold) continue;
      const mix = fade !== 0 ? Math.max(0, Math.min(1, (value - options.threshold) / fade)) : 1;
      const i = pixelIndex(out, x, y);
      if (affect === 'alpha' || affect === 'both') {
        out.data[i + 3] = clampByte((out.data[i + 3] ?? 0) * (1 - mix));
      }
      if (affect === 'luminance' || affect === 'both') {
        const factor = 1 - mix * 0.5;
        out.data[i] = clampByte((out.data[i] ?? 0) * factor);
        out.data[i + 1] = clampByte((out.data[i + 1] ?? 0) * factor);
        out.data[i + 2] = clampByte((out.data[i + 2] ?? 0) * factor);
      }
    }
  }
  return out;
}

function blurHorizontal(buffer: RgbaBuffer, radius: number, edge: NonNullable<BlurApproxOptions['edge']>): RgbaBuffer {
  const out = cloneRgbaBuffer(buffer);
  const diameter = radius * 2 + 1;
  for (let y = 0; y < buffer.height; y++) {
    for (let x = 0; x < buffer.width; x++) {
      const sum: [number, number, number, number] = [0, 0, 0, 0];
      for (let ox = -radius; ox <= radius; ox++) {
        const rgba = sampleRgba(buffer, x + ox, y, { interpolation: 'nearest', edge });
        sum[0] += rgba[0] * 255;
        sum[1] += rgba[1] * 255;
        sum[2] += rgba[2] * 255;
        sum[3] += rgba[3] * 255;
      }
      const i = pixelIndex(out, x, y);
      out.data[i] = clampByte(sum[0] / diameter);
      out.data[i + 1] = clampByte(sum[1] / diameter);
      out.data[i + 2] = clampByte(sum[2] / diameter);
      out.data[i + 3] = clampByte(sum[3] / diameter);
    }
  }
  return out;
}

function blurVertical(buffer: RgbaBuffer, radius: number, edge: NonNullable<BlurApproxOptions['edge']>): RgbaBuffer {
  const out = cloneRgbaBuffer(buffer);
  const diameter = radius * 2 + 1;
  for (let y = 0; y < buffer.height; y++) {
    for (let x = 0; x < buffer.width; x++) {
      const sum: [number, number, number, number] = [0, 0, 0, 0];
      for (let oy = -radius; oy <= radius; oy++) {
        const rgba = sampleRgba(buffer, x, y + oy, { interpolation: 'nearest', edge });
        sum[0] += rgba[0] * 255;
        sum[1] += rgba[1] * 255;
        sum[2] += rgba[2] * 255;
        sum[3] += rgba[3] * 255;
      }
      const i = pixelIndex(out, x, y);
      out.data[i] = clampByte(sum[0] / diameter);
      out.data[i + 1] = clampByte(sum[1] / diameter);
      out.data[i + 2] = clampByte(sum[2] / diameter);
      out.data[i + 3] = clampByte(sum[3] / diameter);
    }
  }
  return out;
}

function morphologyPass(
  buffer: RgbaBuffer,
  options: MorphologyOptions,
  operation: 'erode' | 'dilate',
): RgbaBuffer {
  const radius = Math.floor(options.radius);
  const out = cloneRgbaBuffer(buffer);
  const channel = options.channel ?? 'alpha';
  const preferMax = operation === 'dilate';
  for (let y = 0; y < buffer.height; y++) {
    for (let x = 0; x < buffer.width; x++) {
      let best = preferMax ? -Infinity : Infinity;
      let bestIndex = pixelIndex(buffer, x, y);
      for (let oy = -radius; oy <= radius; oy++) {
        for (let ox = -radius; ox <= radius; ox++) {
          const sx = Math.max(0, Math.min(buffer.width - 1, x + ox));
          const sy = Math.max(0, Math.min(buffer.height - 1, y + oy));
          const si = pixelIndex(buffer, sx, sy);
          const value = channel === 'alpha'
            ? buffer.data[si + 3] ?? 0
            : luminance255(buffer.data[si] ?? 0, buffer.data[si + 1] ?? 0, buffer.data[si + 2] ?? 0);
          if ((preferMax && value > best) || (!preferMax && value < best)) {
            best = value;
            bestIndex = si;
          }
        }
      }
      const di = pixelIndex(out, x, y);
      if (channel === 'alpha') {
        out.data[di + 3] = clampByte(best);
      } else {
        out.data[di] = buffer.data[bestIndex] ?? 0;
        out.data[di + 1] = buffer.data[bestIndex + 1] ?? 0;
        out.data[di + 2] = buffer.data[bestIndex + 2] ?? 0;
      }
    }
  }
  return out;
}
