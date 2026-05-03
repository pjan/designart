import { clampByte, cloneRgbaBuffer, pixelIndex } from './buffer.ts';
import type { RgbaBuffer } from './types.ts';

export function applyVignette(buffer: RgbaBuffer, options: {
  readonly center?: { readonly x: number; readonly y: number };
  readonly strength: number;
  readonly power?: number;
}): RgbaBuffer {
  const out = cloneRgbaBuffer(buffer);
  const cx = options.center?.x ?? out.width * 0.5;
  const cy = options.center?.y ?? out.height * 0.5;
  const maxDist = Math.max(1, Math.hypot(Math.max(cx, out.width - cx), Math.max(cy, out.height - cy)));
  const power = options.power ?? 2;
  for (let y = 0; y < out.height; y++) {
    for (let x = 0; x < out.width; x++) {
      const t = Math.pow(Math.hypot(x - cx, y - cy) / maxDist, power);
      const factor = Math.max(0, 1 - options.strength * t);
      const i = pixelIndex(out, x, y);
      out.data[i] = clampByte((out.data[i] ?? 0) * factor);
      out.data[i + 1] = clampByte((out.data[i + 1] ?? 0) * factor);
      out.data[i + 2] = clampByte((out.data[i + 2] ?? 0) * factor);
    }
  }
  return out;
}
