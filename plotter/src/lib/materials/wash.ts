import { blendRgbaBuffers, clampByte, cloneRgbaBuffer, colorToRgba01, createRgbaBuffer, pixelIndex } from './buffer.ts';
import type { MaterialBlendMode, MaterialColor, MaterialMask, MaterialRuntime, RgbaBuffer, WashBlobMaterialMark } from './types.ts';

export function applyNeighborWash(buffer: RgbaBuffer, options: {
  readonly passes: number;
  readonly mix: number;
  readonly radius?: number;
}, runtime: MaterialRuntime): RgbaBuffer {
  let current = cloneRgbaBuffer(buffer);
  const passes = Math.max(0, Math.floor(options.passes));
  const radius = Math.max(1, Math.floor(options.radius ?? 1));
  for (let pass = 0; pass < passes; pass++) {
    const next = cloneRgbaBuffer(current);
    for (let y = radius; y < current.height - radius; y++) {
      for (let x = radius; x < current.width - radius; x++) {
        const ox = runtime.rng.int(-radius, radius);
        const oy = runtime.rng.int(-radius, radius);
        const i = pixelIndex(current, x, y);
        const j = pixelIndex(current, x + ox, y + oy);
        next.data[i] = clampByte((current.data[i] ?? 0) * (1 - options.mix) + (current.data[j] ?? 0) * options.mix);
        next.data[i + 1] = clampByte((current.data[i + 1] ?? 0) * (1 - options.mix) + (current.data[j + 1] ?? 0) * options.mix);
        next.data[i + 2] = clampByte((current.data[i + 2] ?? 0) * (1 - options.mix) + (current.data[j + 2] ?? 0) * options.mix);
      }
    }
    current = next;
  }
  return current;
}

export function applyGlaze(buffer: RgbaBuffer, options: {
  readonly color: MaterialColor;
  readonly opacity: number;
  readonly mask?: MaterialMask;
  readonly blendMode?: MaterialBlendMode;
}): RgbaBuffer {
  const color = colorToRgba01(options.color);
  const layer = createRgbaBuffer(buffer.width, buffer.height, color);
  for (let y = 0; y < layer.height; y++) {
    for (let x = 0; x < layer.width; x++) {
      const i = pixelIndex(layer, x, y);
      layer.data[i + 3] = clampByte((options.mask?.sample(x, y) ?? 1) * 255);
    }
  }
  return blendRgbaBuffers(buffer, layer, { opacity: options.opacity, blendMode: options.blendMode ?? 'multiply' });
}

export function fogMarks(options: {
  readonly bounds: { readonly minX: number; readonly minY: number; readonly maxX: number; readonly maxY: number };
  readonly cellSize: number;
  readonly threshold: readonly [min: number, max: number];
  readonly radius: readonly [min: number, max: number];
  readonly countLimit?: number;
}, runtime: MaterialRuntime): readonly WashBlobMaterialMark[] {
  const marks: WashBlobMaterialMark[] = [];
  const width = options.bounds.maxX - options.bounds.minX;
  const height = options.bounds.maxY - options.bounds.minY;
  const cols = Math.max(1, Math.floor(width / options.cellSize));
  const rows = Math.max(1, Math.floor(height / options.cellSize));
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      if (options.countLimit !== undefined && marks.length >= options.countLimit) return marks;
      const v = runtime.scalar?.sample(col / cols, row / rows) ?? runtime.rng.next();
      if (v < options.threshold[0] || v > options.threshold[1]) continue;
      const center = {
        x: options.bounds.minX + (col + runtime.rng.next()) * options.cellSize,
        y: options.bounds.minY + (row + runtime.rng.next()) * options.cellSize,
      };
      marks.push({
        kind: 'washBlob',
        center,
        radius: runtime.rng.float(options.radius[0], options.radius[1]),
        softness: runtime.rng.float(0.4, 0.9),
        opacity: runtime.rng.float(0.05, 0.22),
      });
    }
  }
  return marks;
}
