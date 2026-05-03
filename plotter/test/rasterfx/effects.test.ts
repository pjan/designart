import { describe, expect, it } from 'vitest';
import {
  applyBlurApprox,
  applyChannelOffset,
  applyCopyOffsetFeedback,
  applyErosionWear,
  applyMorphology,
  applyPixelSort,
  applyPixelate,
  applyPosterize,
  applyRgbSplit,
  applyVoronoiFilter,
  createRgbaBuffer,
  pixelIndex,
  rasterChunks,
  chunkedRasterPass,
  scalarFieldFromRgba,
  sobelGradient,
} from '../../src/lib/rasterfx';
import { byteAt, gradientXBuffer, rgbaBuffer } from './helpers';

describe('rasterfx effects', () => {
  it('applies channel offset, rgb split, feedback, pixelate, and posterize', () => {
    const input = gradientXBuffer(4, 1);
    expect(applyChannelOffset(input, { red: { x: 1, y: 0 }, edge: 'clamp', interpolation: 'nearest' }).data)
      .toHaveLength(input.data.length);
    expect(applyRgbSplit(input, { amount: 1, edge: 'clamp', interpolation: 'nearest' }).data)
      .toHaveLength(input.data.length);
    expect(applyCopyOffsetFeedback(input, { passes: [{ offset: { x: 1, y: 0 }, opacity: 0.5 }] }).data)
      .toHaveLength(input.data.length);
    expect(byteAt(applyPixelate(input, { blockSize: 2, mode: 'average' }), 0, 0)).toBe(43);
    expect(byteAt(applyPosterize(input, { levels: 2 }), 1, 0)).toBe(0);
  });

  it('sorts eligible pixels deterministically', () => {
    const input = rgbaBuffer(3, 1, [
      [0.7, 0.7, 0.7, 1],
      [0.2, 0.2, 0.2, 1],
      [0.5, 0.5, 0.5, 1],
    ]);
    const out = applyPixelSort(input, { axis: 'x', key: 'luminance' });
    expect([byteAt(out, 0, 0), byteAt(out, 1, 0), byteAt(out, 2, 0)]).toEqual([51, 128, 179]);
  });

  it('applies filters, voronoi, analysis, and chunk helpers', () => {
    const input = createRgbaBuffer(5, 5, [0, 0, 0, 1]);
    input.data[pixelIndex(input, 2, 2)] = 255;
    input.data[pixelIndex(input, 2, 2) + 1] = 255;
    input.data[pixelIndex(input, 2, 2) + 2] = 255;

    expect(byteAt(applyBlurApprox(input, { radius: 1 }), 2, 2)).toBeLessThan(255);
    expect(applyMorphology(input, { operation: 'dilate', channel: 'luminance', radius: 1 }).data)
      .toHaveLength(input.data.length);
    expect(applyErosionWear(input, { field: () => 1, threshold: 0.5 }).data[pixelIndex(input, 0, 0) + 3])
      .toBe(0);
    expect(applyVoronoiFilter(input, { sites: [{ x: 0, y: 0 }, { x: 4, y: 0 }], mode: 'cellId' }).data)
      .toHaveLength(input.data.length);
    expect(scalarFieldFromRgba(input).sample(2, 2)).toBeGreaterThan(0.9);
    expect(sobelGradient(input).magnitude).toHaveLength(25);

    const chunks = rasterChunks(5, 5, { chunkWidth: 3, chunkHeight: 2 });
    const out = chunkedRasterPass(input, chunks, (source, target, chunk) => {
      for (let y = chunk.y; y < chunk.y + chunk.height; y++) {
        for (let x = chunk.x; x < chunk.x + chunk.width; x++) {
          const i = pixelIndex(source, x, y);
          target.data[i] = source.data[i] ?? 0;
          target.data[i + 1] = source.data[i + 1] ?? 0;
          target.data[i + 2] = source.data[i + 2] ?? 0;
          target.data[i + 3] = source.data[i + 3] ?? 0;
        }
      }
    });
    expect(out.data).toEqual(input.data);
  });
});
