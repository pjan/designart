import type { ScalarField } from '$lib/scalarfield';
import { assertRgbaBuffer, luminance255, pixelIndex } from './buffer.ts';
import { sampleRgba } from './sample.ts';
import type {
  RasterGradientBuffer,
  RasterScalarAdapterOptions,
  RasterScalarChannel,
  RgbaBuffer,
  SobelOptions,
} from './types.ts';

export function scalarFieldFromRgba(
  buffer: RgbaBuffer,
  options: RasterScalarAdapterOptions = {},
): ScalarField {
  assertRgbaBuffer(buffer);
  const channel = options.channel ?? 'luminance';
  return {
    sample: (x, y) => {
      const rgba = sampleRgba(buffer, x, y, { interpolation: 'bilinear', edge: 'clamp' });
      return scalarFromRgba(rgba[0] * 255, rgba[1] * 255, rgba[2] * 255, rgba[3] * 255, channel);
    },
    metadata: { kind: 'raster', rangeKind: 'unit', range: { min: 0, max: 1 }, label: 'rasterfx.rgba' },
    domain: { x: 0, y: 0, width: buffer.width, height: buffer.height },
  };
}

export function sobelGradient(buffer: RgbaBuffer, options: SobelOptions = {}): RasterGradientBuffer {
  assertRgbaBuffer(buffer);
  const dx = new Float32Array(buffer.width * buffer.height);
  const dy = new Float32Array(buffer.width * buffer.height);
  const magnitude = new Float32Array(buffer.width * buffer.height);
  const channel = options.channel ?? 'luminance';
  for (let y = 0; y < buffer.height; y++) {
    for (let x = 0; x < buffer.width; x++) {
      const gx =
        -scalarAt(buffer, x - 1, y - 1, channel) +
        scalarAt(buffer, x + 1, y - 1, channel) -
        2 * scalarAt(buffer, x - 1, y, channel) +
        2 * scalarAt(buffer, x + 1, y, channel) -
        scalarAt(buffer, x - 1, y + 1, channel) +
        scalarAt(buffer, x + 1, y + 1, channel);
      const gy =
        -scalarAt(buffer, x - 1, y - 1, channel) -
        2 * scalarAt(buffer, x, y - 1, channel) -
        scalarAt(buffer, x + 1, y - 1, channel) +
        scalarAt(buffer, x - 1, y + 1, channel) +
        2 * scalarAt(buffer, x, y + 1, channel) +
        scalarAt(buffer, x + 1, y + 1, channel);
      const index = y * buffer.width + x;
      dx[index] = gx;
      dy[index] = gy;
      magnitude[index] = Math.hypot(gx, gy);
    }
  }
  return { width: buffer.width, height: buffer.height, dx, dy, magnitude };
}

function scalarAt(buffer: RgbaBuffer, x: number, y: number, channel: RasterScalarChannel): number {
  const cx = Math.max(0, Math.min(buffer.width - 1, x));
  const cy = Math.max(0, Math.min(buffer.height - 1, y));
  const i = pixelIndex(buffer, cx, cy);
  return scalarFromRgba(
    buffer.data[i] ?? 0,
    buffer.data[i + 1] ?? 0,
    buffer.data[i + 2] ?? 0,
    buffer.data[i + 3] ?? 0,
    channel,
  );
}

function scalarFromRgba(
  r: number,
  g: number,
  b: number,
  a: number,
  channel: RasterScalarChannel,
): number {
  switch (channel) {
    case 'red':
      return r / 255;
    case 'green':
      return g / 255;
    case 'blue':
      return b / 255;
    case 'alpha':
      return a / 255;
    case 'luminance':
      return luminance255(r, g, b) / 255;
  }
}
