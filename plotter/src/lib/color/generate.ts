import { hexToHsl01, hsl01ToHex, rgb01ToHex } from './hex.ts';
import { oklchToHex } from './oklch.ts';
import type { HexColor, NeutralRampConfig, OklchRampConfig, PaletteVariantConfig } from './types.ts';

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function wrap01(value: number): number {
  return ((value % 1) + 1) % 1;
}

function harmonyOffsets(harmony: PaletteVariantConfig['harmony'], count: number): number[] {
  if (harmony === 'complementary') return [0, 0.5];
  if (harmony === 'splitComplementary') return [0, 5 / 12, 7 / 12];
  if (harmony === 'triadic') return [0, 1 / 3, 2 / 3];
  if (harmony === 'tetradic') return [0, 0.25, 0.5, 0.75];
  if (harmony === 'analogous') return [-1 / 12, 0, 1 / 12];
  return Array.from({ length: Math.max(1, count) }, (_, index) => (count <= 1 ? 0 : index / count));
}

export function generateHarmonyPalette(base: HexColor, config: PaletteVariantConfig): readonly HexColor[] {
  const [h, s, l] = hexToHsl01(base);
  if (config.harmony === 'achromatic') return generateNeutralRamp({ from: l, to: 1 - l, count: config.count });

  const offsets = harmonyOffsets(config.harmony, config.count);
  return Array.from({ length: config.count }, (_, index) => {
    const offset = offsets[index % offsets.length] ?? 0;
    const lightnessOffset = config.count <= 1 ? 0 : (index / (config.count - 1) - 0.5) * (config.lightnessJitter ?? 0.2);
    const saturationOffset = (index % 2 === 0 ? 1 : -1) * (config.saturationJitter ?? 0);
    return hsl01ToHex([
      wrap01(h + offset + (config.hueJitter ?? 0) * 0),
      clamp01(s + saturationOffset),
      clamp01(l + lightnessOffset),
    ]);
  });
}

export function generateOklchRamp(config: OklchRampConfig): readonly HexColor[] {
  if (config.count <= 0) return [];
  if (config.count === 1) return [rgb01ToHex([config.fromLightness, config.fromLightness, config.fromLightness])];
  return Array.from({ length: config.count }, (_, index) => {
    const t = index / (config.count - 1);
    const lightness = config.fromLightness + (config.toLightness - config.fromLightness) * t;
    return oklchToHex([clamp01(lightness), Math.max(0, config.chroma), config.hue]) as HexColor;
  });
}

export function generateNeutralRamp(config: NeutralRampConfig): readonly HexColor[] {
  if (config.count <= 0) return [];
  if (config.count === 1) {
    const value = clamp01(config.from);
    return [rgb01ToHex([value, value, value])];
  }
  return Array.from({ length: config.count }, (_, index) => {
    const t = index / (config.count - 1);
    const value = clamp01(config.from + (config.to - config.from) * t);
    return rgb01ToHex([value, value, value]);
  });
}
