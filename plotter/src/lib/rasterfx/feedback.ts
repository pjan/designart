import { blendRgbaBuffers } from './blend.ts';
import { assertRgbaBuffer, cloneRgbaBuffer, writeRgba01 } from './buffer.ts';
import { sampleRgba } from './sample.ts';
import type { CopyOffsetFeedbackOptions, RgbaBuffer } from './types.ts';

export function applyCopyOffsetFeedback(
  buffer: RgbaBuffer,
  options: CopyOffsetFeedbackOptions,
): RgbaBuffer {
  assertRgbaBuffer(buffer);
  let current = cloneRgbaBuffer(buffer);
  const decay = options.decay ?? 1;
  for (const pass of options.passes) {
    const shiftedData = new Uint8ClampedArray(buffer.data.length);
    for (let y = 0; y < buffer.height; y++) {
      for (let x = 0; x < buffer.width; x++) {
        const rgba = sampleRgba(current, x + pass.offset.x, y + pass.offset.y, {
          interpolation: 'nearest',
          edge: pass.edge ?? 'transparent',
        });
        writeRgba01(shiftedData, 4 * (y * buffer.width + x), rgba);
      }
    }
    const shifted = { width: buffer.width, height: buffer.height, data: shiftedData };
    current = blendRgbaBuffers(current, shifted, {
      opacity: (pass.opacity ?? 1) * decay,
      blendMode: pass.blendMode ?? 'normal',
    });
  }
  return current;
}
