import { describe, expect, it } from 'vitest';
import {
  cosinePalette,
  cosinePaletteHex,
  createColorScale,
  generateHarmonyPalette,
  generateNeutralRamp,
  generateOklchRamp,
  sampleColorScale,
} from '../../src/lib/color/index.js';

describe('color scales and generation', () => {
  it('samples a color scale', () => {
    const scale = createColorScale({
      stops: [
        { t: 0, color: '#000000' },
        { t: 1, color: '#ffffff' },
      ],
      space: 'srgb',
    });
    expect(scale(0.5)).toBe('#808080');
    expect(sampleColorScale({ stops: [{ t: 0, color: '#000000' }, { t: 1, color: '#ffffff' }], space: 'srgb' }, 3)).toEqual([
      '#000000',
      '#808080',
      '#ffffff',
    ]);
  });

  it('evaluates cosine palettes as RGB and hex', () => {
    const config = {
      a: [0.5, 0.5, 0.5] as const,
      b: [0.5, 0.5, 0.5] as const,
      c: [1, 1, 1] as const,
      d: [0, 0.33, 0.67] as const,
    };
    expect(cosinePalette(config, 0).length).toBe(3);
    expect(cosinePaletteHex(config, 0)).toMatch(/^#[0-9a-f]{6}$/);
  });

  it('generates deterministic harmony and ramp palettes', () => {
    expect(generateHarmonyPalette('#336699', { count: 3, harmony: 'triadic' }).length).toBe(3);
    expect(generateNeutralRamp({ from: 0, to: 1, count: 3 })).toEqual(['#000000', '#808080', '#ffffff']);
    expect(generateOklchRamp({ hue: 260, chroma: 0.05, fromLightness: 0.2, toLightness: 0.8, count: 3 })).toHaveLength(3);
  });
});
