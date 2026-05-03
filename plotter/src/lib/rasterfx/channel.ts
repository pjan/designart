import { assertRgbaBuffer, pixelIndex } from './buffer.ts';
import { sampleRgba } from './sample.ts';
import type { ApplyChannelOffsetOptions, ApplyRgbSplitOptions, RgbaBuffer } from './types.ts';

export function applyChannelOffset(
  buffer: RgbaBuffer,
  options: ApplyChannelOffsetOptions,
): RgbaBuffer {
  assertRgbaBuffer(buffer);
  const out = new Uint8ClampedArray(buffer.data.length);
  const red = options.red ?? { x: 0, y: 0 };
  const green = options.green ?? { x: 0, y: 0 };
  const blue = options.blue ?? { x: 0, y: 0 };
  const alpha = options.alpha ?? { x: 0, y: 0 };
  for (let y = 0; y < buffer.height; y++) {
    for (let x = 0; x < buffer.width; x++) {
      const i = pixelIndex(buffer, x, y);
      out[i] = Math.round(sampleRgba(buffer, x + red.x, y + red.y, options)[0] * 255);
      out[i + 1] = Math.round(sampleRgba(buffer, x + green.x, y + green.y, options)[1] * 255);
      out[i + 2] = Math.round(sampleRgba(buffer, x + blue.x, y + blue.y, options)[2] * 255);
      out[i + 3] = Math.round(sampleRgba(buffer, x + alpha.x, y + alpha.y, options)[3] * 255);
    }
  }
  return { width: buffer.width, height: buffer.height, data: out };
}

export function applyRgbSplit(buffer: RgbaBuffer, options: ApplyRgbSplitOptions): RgbaBuffer {
  const angle = options.angle ?? 0;
  const dx = Math.cos(angle) * options.amount;
  const dy = Math.sin(angle) * options.amount;
  const out = applyChannelOffset(buffer, {
    ...options,
    red: { x: -dx, y: -dy },
    green: { x: 0, y: 0 },
    blue: { x: dx, y: dy },
    alpha: options.preserveAlpha === false ? { x: dx, y: dy } : { x: 0, y: 0 },
  });
  return out;
}
