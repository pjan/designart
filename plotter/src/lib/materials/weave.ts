import { clampByte, cloneRgbaBuffer, pixelIndex } from './buffer.ts';
import type { MaterialRuntime, RgbaBuffer } from './types.ts';

export function applyCanvasWeave(buffer: RgbaBuffer, options: {
  readonly spacingX: number;
  readonly spacingY: number;
  readonly strength: number;
  readonly jitter?: number;
}, runtime: MaterialRuntime): RgbaBuffer {
  const spacingX = Math.max(1, Math.round(options.spacingX));
  const spacingY = Math.max(1, Math.round(options.spacingY));
  const out = cloneRgbaBuffer(buffer);
  for (let y = 0; y < out.height; y++) {
    for (let x = 0; x < out.width; x++) {
      const horizontal = y % spacingY === 0 ? options.strength : 0;
      const vertical = x % spacingX === 0 ? options.strength : 0;
      const dark = Math.max(horizontal, vertical) * (1 - (options.jitter ?? 0) * runtime.rng.next());
      if (dark <= 0) continue;
      const i = pixelIndex(out, x, y);
      out.data[i] = clampByte((out.data[i] ?? 0) - dark);
      out.data[i + 1] = clampByte((out.data[i + 1] ?? 0) - dark);
      out.data[i + 2] = clampByte((out.data[i + 2] ?? 0) - dark);
    }
  }
  return out;
}
