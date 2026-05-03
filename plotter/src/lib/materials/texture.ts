import { interpolateHex, rgb01ToHex, type Rgba01 } from '$lib/color';
import { blendRgbaBuffers, clampByte, clampUnit, cloneRgbaBuffer, colorToRgba01, createRgbaBuffer, luminance255, pixelIndex } from './buffer.ts';
import type { MaterialTextureOverlayConfig, RgbaBuffer } from './types.ts';

function wrapCoord(value: number, max: number, mode: MaterialTextureOverlayConfig['wrap']): number {
  if (max <= 1) return 0;
  if (mode === 'repeat') return ((Math.floor(value) % max) + max) % max;
  if (mode === 'mirror') {
    const period = max * 2;
    const wrapped = ((Math.floor(value) % period) + period) % period;
    return wrapped >= max ? period - wrapped - 1 : wrapped;
  }
  return Math.max(0, Math.min(max - 1, Math.floor(value)));
}

export function applyTextureOverlay(buffer: RgbaBuffer, options: MaterialTextureOverlayConfig): RgbaBuffer {
  const scale = options.scale ?? 1;
  if (!Number.isFinite(scale) || scale <= 0) throw new Error('applyTextureOverlay scale must be positive');
  const layer = createRgbaBuffer(buffer.width, buffer.height, [0, 0, 0, 0]);
  const offset = options.offset ?? { x: 0, y: 0 };
  const wrap = options.wrap ?? 'repeat';
  for (let y = 0; y < buffer.height; y++) {
    for (let x = 0; x < buffer.width; x++) {
      const tx = wrapCoord((x - offset.x) / scale, options.texture.width, wrap);
      const ty = wrapCoord((y - offset.y) / scale, options.texture.height, wrap);
      const si = pixelIndex(options.texture, tx, ty);
      const di = pixelIndex(layer, x, y);
      layer.data[di] = options.texture.data[si] ?? 0;
      layer.data[di + 1] = options.texture.data[si + 1] ?? 0;
      layer.data[di + 2] = options.texture.data[si + 2] ?? 0;
      layer.data[di + 3] = options.texture.data[si + 3] ?? 255;
    }
  }
  return blendRgbaBuffers(buffer, layer, { opacity: options.opacity, blendMode: options.blendMode ?? 'overlay' });
}

export function applyColorRamp(buffer: RgbaBuffer, options: {
  readonly stops: readonly { readonly t: number; readonly color: string | Rgba01 | readonly [number, number, number] }[];
  readonly channel?: 'luminance' | 'red' | 'green' | 'blue';
}): RgbaBuffer {
  if (options.stops.length === 0) throw new Error('applyColorRamp requires at least one stop');
  const stops = [...options.stops].sort((a, b) => a.t - b.t);
  const out = cloneRgbaBuffer(buffer);
  for (let i = 0; i < out.data.length; i += 4) {
    const value = channelValue(out, i, options.channel ?? 'luminance');
    const color = sampleRamp(stops, value);
    out.data[i] = clampByte(color[0] * 255);
    out.data[i + 1] = clampByte(color[1] * 255);
    out.data[i + 2] = clampByte(color[2] * 255);
  }
  return out;
}

function channelValue(buffer: RgbaBuffer, i: number, channel: 'luminance' | 'red' | 'green' | 'blue'): number {
  if (channel === 'red') return (buffer.data[i] ?? 0) / 255;
  if (channel === 'green') return (buffer.data[i + 1] ?? 0) / 255;
  if (channel === 'blue') return (buffer.data[i + 2] ?? 0) / 255;
  return luminance255(buffer.data[i] ?? 0, buffer.data[i + 1] ?? 0, buffer.data[i + 2] ?? 0) / 255;
}

function sampleRamp(
  stops: { readonly t: number; readonly color: string | Rgba01 | readonly [number, number, number] }[],
  value: number,
): Rgba01 {
  if (stops.length === 0) return [0, 0, 0, 1];
  const t = clampUnit(value);
  const first = stops[0];
  if (!first) return [0, 0, 0, 1];
  if (t <= first.t) return colorToRgba01(first.color);
  for (let i = 1; i < stops.length; i++) {
    const prev = stops[i - 1];
    const next = stops[i];
    if (!prev || !next) continue;
    if (t <= next.t) {
      const localT = (t - prev.t) / Math.max(1e-9, next.t - prev.t);
      const prevHex = rgb01ToHex(colorToRgba01(prev.color).slice(0, 3) as [number, number, number]);
      const nextHex = rgb01ToHex(colorToRgba01(next.color).slice(0, 3) as [number, number, number]);
      return colorToRgba01(interpolateHex(prevHex, nextHex, localT, { space: 'srgb' }));
    }
  }
  const last = stops[stops.length - 1];
  return colorToRgba01(last?.color);
}
