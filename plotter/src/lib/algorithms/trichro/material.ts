import type { TrichroParams } from './params.ts';
import { polygonCentroid, type PolygonFace } from './geometry.ts';
import {
  TRICHRO_DESIGN_HEIGHT,
  TRICHRO_DESIGN_WIDTH,
  type TrichroScene,
  type TrichroSceneGroup,
} from './scene.ts';
import { getNoiseStats, type NoiseStats, type ValueNoise3D } from './noise.ts';
import { hexToHsl, type HslColor } from './color-utils.ts';

export interface TrichroMaterialBuildContext {
  paletteFieldCache: Map<string, string[]>;
  paletteFieldNoiseStatsByTension: Map<number, NoiseStats>;
  lightnessNoiseStatsByScale: Map<number, NoiseStats>;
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

export function createTrichroMaterialBuildContext(): TrichroMaterialBuildContext {
  return {
    paletteFieldCache: new Map(),
    paletteFieldNoiseStatsByTension: new Map(),
    lightnessNoiseStatsByScale: new Map(),
  };
}

function pickPaletteColor(
  variant: string[],
  pos: [number, number],
  tension: number,
  noise: ValueNoise3D,
  context: TrichroMaterialBuildContext,
): string {
  if (variant.length <= 1) return variant[0] ?? '';

  const divisionsX = TRICHRO_DESIGN_WIDTH / tension;
  const divisionsY = TRICHRO_DESIGN_HEIGHT / tension;
  const cellX = Math.floor(pos[0] / divisionsX);
  const cellY = Math.floor(pos[1] / divisionsY);
  const cacheKey = `${cellX}:${cellY}:${variant.join('|')}`;

  let cached = context.paletteFieldCache.get(cacheKey);
  if (!cached) {
    cached = [...variant];
    context.paletteFieldCache.set(cacheKey, cached);
  }

  let noiseStats = context.paletteFieldNoiseStatsByTension.get(tension);
  if (!noiseStats) {
    noiseStats = getNoiseStats(
      noise,
      {
        cellSize: tension,
        columns: Math.ceil(TRICHRO_DESIGN_WIDTH / tension),
        rows: Math.ceil(TRICHRO_DESIGN_HEIGHT / tension),
        marginX: 0,
        marginY: 0,
        cellWidthPx: tension,
        cellHeightPx: tension,
      },
      tension,
      0,
      easeInOutSine,
    );
    context.paletteFieldNoiseStatsByTension.set(tension, noiseStats);
  }

  const rawNoise = easeInOutSine(noise.sample(pos[0] / tension, pos[1] / tension, 0));
  const index =
    Math.floor(
      Math.max(
        0,
        Math.min(
          cached.length - 1,
          noiseStats.max === noiseStats.min
            ? 0
            : ((rawNoise - noiseStats.min) / (noiseStats.max - noiseStats.min)) *
                (cached.length - 1),
        ),
      ),
    ) % cached.length;

  return cached[index] ?? cached[0] ?? '';
}

function resolveFrontColorAtPosition(
  scene: TrichroScene,
  group: TrichroSceneGroup,
  position: [number, number],
  params: Readonly<TrichroParams>,
  context: TrichroMaterialBuildContext,
  useAlternateVariant = false,
): string {
  const useSecondary =
    !params.palette.singlePaletteMode &&
    (useAlternateVariant ? !group.useSecondaryPalette : group.useSecondaryPalette);
  const variant = useSecondary
    ? scene.paletteState.secondaryVariant
    : scene.paletteState.primaryVariant;
  const fallback =
    variant[0] ?? scene.paletteState.palette.base[0] ?? scene.paletteState.background;
  if (variant.length === 0) return fallback;

  const tension = Math.max(1, params.palette.paletteFieldTension);
  const color = pickPaletteColor(
    variant,
    group.paletteAnchor ?? position,
    tension,
    scene.noise,
    context,
  );
  return color || fallback;
}

export function resolvePolygonHsl(
  polygon: PolygonFace,
  group: TrichroSceneGroup,
  scene: TrichroScene,
  params: Readonly<TrichroParams>,
  context: TrichroMaterialBuildContext,
  useAlternateVariant = false,
): HslColor {
  const centroid = polygonCentroid(polygon.points);
  const baseColor = resolveFrontColorAtPosition(
    scene,
    group,
    centroid,
    params,
    context,
    useAlternateVariant,
  );
  const hsl = [...hexToHsl(baseColor)] as HslColor;

  const lightnessNoiseScale = params.palette.paletteLightnessNoiseScale;
  const lightnessJitter = params.palette.paletteLightnessJitter;
  let noiseStats = context.lightnessNoiseStatsByScale.get(lightnessNoiseScale);
  if (!noiseStats) {
    noiseStats = getNoiseStats(scene.noise, scene.grid, lightnessNoiseScale);
    context.lightnessNoiseStatsByScale.set(lightnessNoiseScale, noiseStats);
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

  const offsets =
    scene.useDiagonalLabelOffsets || params.palette.labelLightnessOffsetsMode === 'diagonal'
      ? DIAGONAL_LABEL_LIGHTNESS_OFFSETS
      : DEFAULT_LABEL_LIGHTNESS_OFFSETS;
  hsl[2] += offsets[polygon.label] ?? 0;

  hsl[0] += scene.random.num(-0.01, 0.01);
  hsl[2] += scene.random.num(-0.01, 0.01);

  hsl[0] = Math.max(0, Math.min(1, hsl[0]));
  hsl[1] = Math.max(0, Math.min(1, hsl[1]));
  hsl[2] = Math.max(0.1, Math.min(0.81, hsl[2]));

  return hsl;
}
