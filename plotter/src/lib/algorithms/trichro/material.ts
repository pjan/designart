import { polygonCentroid, type PolygonFace } from './geometry.ts';
import {
  TRICHRO_DESIGN_HEIGHT,
  TRICHRO_DESIGN_WIDTH,
  type TrichroScene,
  type TrichroSceneGroup,
} from './scene.ts';
import { getNoiseStatsOverArea, type NoiseStats, type ValueNoise3D } from './noise.ts';
import { hexToHsl, type HslColor } from './color-utils.ts';
import type { TrichroPaletteState } from './params.ts';
import type { DualHashRandom } from './prng.ts';

export interface MaterialNoiseCache {
  byTension: Map<number, NoiseStats>;
  byScale: Map<number, NoiseStats>;
}

export function createMaterialNoiseCache(): MaterialNoiseCache {
  return { byTension: new Map(), byScale: new Map() };
}

const DEFAULT_LABEL_LIGHTNESS_OFFSETS: Readonly<Record<string, number>> = {
  up: 0.1,
  down: -0.12,
  left: 0.05,
  right: -0.12,
  upLeft: 0.06,
  upRight: 0.1,
  downLeft: -0.08,
  downRight: -0.11,
  front: 0,
  bg: 0,
};

const DIAGONAL_LABEL_LIGHTNESS_OFFSETS: Readonly<Record<string, number>> = {
  up: 0.1,
  down: -0.12,
  left: -0.12,
  right: 0.05,
  upLeft: 0.1,
  upRight: 0.3,
  downLeft: -0.11,
  downRight: -0.08,
  front: 0,
  bg: 0,
};

function easeInOutSine(t: number): number {
  return -(Math.cos(Math.PI * t) - 1) / 2;
}

function pickPaletteColor(
  variant: string[],
  pos: [number, number],
  tension: number,
  noise: ValueNoise3D,
  cache: MaterialNoiseCache,
): string {
  if (variant.length <= 1) return variant[0] ?? '';

  let noiseStats = cache.byTension.get(tension);
  if (!noiseStats) {
    noiseStats = getNoiseStatsOverArea(
      noise,
      TRICHRO_DESIGN_WIDTH,
      TRICHRO_DESIGN_HEIGHT,
      tension,
      0,
      easeInOutSine,
    );
    cache.byTension.set(tension, noiseStats);
  }

  const rawNoise = easeInOutSine(noise.sample(pos[0] / tension, pos[1] / tension, 0));
  const index =
    Math.floor(
      Math.max(
        0,
        Math.min(
          variant.length - 1,
          noiseStats.max === noiseStats.min
            ? 0
            : ((rawNoise - noiseStats.min) / (noiseStats.max - noiseStats.min)) *
                (variant.length - 1),
        ),
      ),
    ) % variant.length;

  return variant[index] ?? variant[0] ?? '';
}

function resolveFrontColorAtPosition(
  scene: TrichroScene,
  group: TrichroSceneGroup,
  position: [number, number],
  config: Readonly<TrichroPaletteState>,
  cache: MaterialNoiseCache,
  useAlternateVariant = false,
): string {
  const useSecondary =
    !config.singlePaletteMode &&
    (useAlternateVariant ? !group.useSecondaryPalette : group.useSecondaryPalette);
  const variant = useSecondary
    ? scene.paletteState.secondaryVariant
    : scene.paletteState.primaryVariant;
  const fallback =
    variant[0] ?? scene.paletteState.palette.base[0] ?? scene.paletteState.background;
  if (variant.length === 0) return fallback;

  const tension = Math.max(1, config.fieldTension);
  const color = pickPaletteColor(
    variant,
    group.paletteAnchor ?? position,
    tension,
    scene.noise,
    cache,
  );
  return color || fallback;
}

export function resolvePolygonHsl(
  polygon: PolygonFace,
  group: TrichroSceneGroup,
  scene: TrichroScene,
  config: Readonly<TrichroPaletteState>,
  cache: MaterialNoiseCache,
  rng: DualHashRandom,
  useAlternateVariant = false,
): HslColor {
  const centroid = polygonCentroid(polygon.points);
  const baseColor = resolveFrontColorAtPosition(
    scene,
    group,
    centroid,
    config,
    cache,
    useAlternateVariant,
  );
  const hsl = [...hexToHsl(baseColor)] as HslColor;

  const lightnessNoiseScale = config.lightnessNoiseScale;
  const lightnessJitter = config.lightnessJitter;
  let noiseStats = cache.byScale.get(lightnessNoiseScale);
  if (!noiseStats) {
    noiseStats = getNoiseStatsOverArea(
      scene.noise,
      TRICHRO_DESIGN_WIDTH,
      TRICHRO_DESIGN_HEIGHT,
      lightnessNoiseScale,
    );
    cache.byScale.set(lightnessNoiseScale, noiseStats);
  }
  const [cx, cy] = group.centroid;
  const rawNoise = scene.noise.sample(cx / lightnessNoiseScale, cy / lightnessNoiseScale, 0);
  const jitter =
    polygon.label === 'bg'
      ? 0
      : noiseStats.max === noiseStats.min
        ? 0
        : ((rawNoise - noiseStats.min) / (noiseStats.max - noiseStats.min)) * 2 * lightnessJitter -
          lightnessJitter;
  hsl[2] += jitter;

  if (config.labelLightnessOffsetsMode !== 'zeroed') {
    const offsets =
      scene.useDiagonalLabelOffsets || config.labelLightnessOffsetsMode === 'diagonal'
        ? DIAGONAL_LABEL_LIGHTNESS_OFFSETS
        : DEFAULT_LABEL_LIGHTNESS_OFFSETS;
    hsl[2] += offsets[polygon.label] ?? 0;
  }

  hsl[0] += rng.num(-0.01, 0.01);
  hsl[2] += rng.num(-0.01, 0.01);

  hsl[0] = Math.max(0, Math.min(1, hsl[0]));
  hsl[1] = Math.max(0, Math.min(1, hsl[1]));
  hsl[2] = Math.max(0.1, Math.min(0.81, hsl[2]));

  return hsl;
}
