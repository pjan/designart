import { TAU, clamp01 } from '$lib/math';
import { interpolateHex } from './interpolate.ts';
import { rgb01ToHex } from './hex.ts';
import type { ColorScale, CosinePaletteConfig, HexColor, Rgb01 } from './types.ts';

export function cosinePalette(config: CosinePaletteConfig, t: number): Rgb01 {
  return [
    config.a[0] + config.b[0] * Math.cos(TAU * (config.c[0] * t + config.d[0])),
    config.a[1] + config.b[1] * Math.cos(TAU * (config.c[1] * t + config.d[1])),
    config.a[2] + config.b[2] * Math.cos(TAU * (config.c[2] * t + config.d[2])),
  ];
}

export function cosinePaletteHex(config: CosinePaletteConfig, t: number): HexColor {
  return rgb01ToHex(cosinePalette(config, t));
}

export function createColorScale<TColor extends HexColor>(config: ColorScale<TColor>): (t: number) => HexColor {
  const stops = [...config.stops].sort((left, right) => left.t - right.t);
  return (input: number): HexColor => {
    if (stops.length === 0) return '#000000';
    const t = config.clamp === false ? input : clamp01(input);
    const first = stops[0];
    const last = stops.at(-1);
    if (!first || !last) return '#000000';
    if (t <= first.t) return first.color;
    if (t >= last.t) return last.color;

    for (let index = 0; index < stops.length - 1; index++) {
      const left = stops[index];
      const right = stops[index + 1];
      if (!left || !right) continue;
      if (t >= left.t && t <= right.t) {
        const localT = right.t === left.t ? 0 : (t - left.t) / (right.t - left.t);
        return interpolateHex(left.color, right.color, localT, {
          space: config.space,
          hue: config.hue,
          clamp: true,
        });
      }
    }
    return last.color;
  };
}

export function sampleColorScale<TColor extends HexColor>(config: ColorScale<TColor>, count: number): readonly HexColor[] {
  if (count <= 0) return [];
  const scale = createColorScale(config);
  if (count === 1) return [scale(0)];
  return Array.from({ length: count }, (_, index) => scale(index / (count - 1)));
}

export function quantizeColorScale<TColor extends HexColor>(config: ColorScale<TColor>, count: number): readonly HexColor[] {
  return sampleColorScale(config, count);
}
