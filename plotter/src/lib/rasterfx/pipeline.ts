import { assertRgbaBuffer, createRgbaBuffer } from './buffer.ts';
import type { ChunkedRasterPassOptions, RasterChunk, RasterChunkPassFn, RgbaBuffer } from './types.ts';

export function rasterChunks(
  width: number,
  height: number,
  options: ChunkedRasterPassOptions,
): RasterChunk[] {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0) {
    throw new Error('rasterChunks dimensions must be positive integers');
  }
  const chunkWidth = Math.floor(options.chunkWidth);
  const chunkHeight = Math.floor(options.chunkHeight);
  if (chunkWidth <= 0 || chunkHeight <= 0) {
    throw new Error('chunk dimensions must be positive integers');
  }
  const chunks: RasterChunk[] = [];
  for (let y = 0; y < height; y += chunkHeight) {
    for (let x = 0; x < width; x += chunkWidth) {
      chunks.push({
        x,
        y,
        width: Math.min(chunkWidth, width - x),
        height: Math.min(chunkHeight, height - y),
      });
    }
  }
  return chunks;
}

export function chunkedRasterPass(
  input: RgbaBuffer,
  chunks: readonly RasterChunk[],
  fn: RasterChunkPassFn,
): RgbaBuffer {
  assertRgbaBuffer(input);
  const output = createRgbaBuffer(input.width, input.height, [0, 0, 0, 0]);
  for (const chunk of chunks) {
    if (
      chunk.x < 0 ||
      chunk.y < 0 ||
      chunk.width <= 0 ||
      chunk.height <= 0 ||
      chunk.x + chunk.width > input.width ||
      chunk.y + chunk.height > input.height
    ) {
      throw new Error('chunk bounds must be inside the input buffer');
    }
    fn(input, output, chunk);
  }
  return output;
}
