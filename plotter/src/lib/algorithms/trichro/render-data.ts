import type { TrichroParams } from './params.ts';
import {
  TRICHRO_DESIGN_HEIGHT,
  TRICHRO_DESIGN_WIDTH,
  type TrichroScene,
  type TrichroSceneGroup,
} from './scene.ts';
import { DualHashRandom } from './prng.ts';
import { getNoiseStats } from './noise.ts';
import { hexToHsl, hexToRgba, type HslColor, type RgbaColor } from './color-utils.ts';
import {
  MAX_RENDER_POLYGONS,
  MAX_RENDER_VERTICES,
} from './render-limits.ts';
import {
  resolveTrichroConfig,
  type ResolvedMaterialConfig,
  type ResolvedRenderDataConfig,
} from './config-resolver.ts';
import {
  createTrichroMaterialBuildContext,
  resolvePolygonHsl,
  type TrichroMaterialBuildContext,
} from './material.ts';

type Rgba = RgbaColor;
type Hsl = HslColor;

export interface TrichroRenderLayer {
  quadVertices: Float32Array;
  polygonCount: number;
  polygonVertices: Float32Array;
  polygonIndexData: Int32Array;
  polygonColors: Float32Array; // HSL vec3, stride 3
  polygonAltColors: Float32Array; // HSL vec3, stride 3
  isBackground: boolean;
  drawOutlines: boolean;
  gridBleedThrough: boolean;
  polygonDetailData: Int32Array;
}

export interface TrichroRenderData {
  backgroundColor: Rgba;
  backgroundHsl: Hsl;
  highlightColor: Hsl;
  lineColor: Hsl;
  gridWidth: number;
  gridMarginX: number;
  gridMarginY: number;
  randomValues: Float32Array;
  uvSpiralMap: Float32Array;
  frameMargin: number;
  layers: TrichroRenderLayer[];
}

function createQuadVertices(minX: number, minY: number, maxX: number, maxY: number): Float32Array {
  return new Float32Array([minX, minY, maxX, minY, minX, maxY, maxX, maxY]);
}

function buildLayerFromGroup(
  scene: TrichroScene,
  group: TrichroSceneGroup,
  config: Readonly<ResolvedRenderDataConfig>,
  materialConfig: Readonly<ResolvedMaterialConfig>,
  context: TrichroMaterialBuildContext,
): TrichroRenderLayer {
  const polygonVertices = new Float32Array(MAX_RENDER_VERTICES * 2);
  const polygonIndexData = new Int32Array(MAX_RENDER_POLYGONS * 2);
  const polygonColors = new Float32Array(MAX_RENDER_POLYGONS * 3);
  const polygonAltColors = new Float32Array(MAX_RENDER_POLYGONS * 3);
  const polygonDetailData = new Int32Array(MAX_RENDER_POLYGONS);
  const padding = 3 * scene.grid.cellSize;

  let polygonCount = 0;
  let vertexOffset = 0;
  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;

  for (const polygon of group.polygons) {
    if (polygonCount >= MAX_RENDER_POLYGONS) break;
    if (vertexOffset + polygon.points.length > MAX_RENDER_VERTICES) break;

    polygonIndexData[polygonCount * 2] = vertexOffset;
    polygonIndexData[polygonCount * 2 + 1] = polygon.points.length;

    const polygonColor = resolvePolygonHsl(polygon, group, scene, materialConfig, context);
    const polygonAltColor = resolvePolygonHsl(
      polygon,
      group,
      scene,
      materialConfig,
      context,
      true,
    );
    polygonColors.set(polygonColor, polygonCount * 3);
    polygonAltColors.set(polygonAltColor, polygonCount * 3);
    polygonDetailData[polygonCount] = polygon.detail ?? 0;

    for (const [pointX, pointY] of polygon.points) {
      const snappedX = Math.round(pointX);
      const snappedY = Math.round(TRICHRO_DESIGN_HEIGHT - pointY);
      polygonVertices[vertexOffset * 2] = snappedX;
      polygonVertices[vertexOffset * 2 + 1] = snappedY;
      vertexOffset += 1;
      minX = Math.min(minX, snappedX);
      minY = Math.min(minY, snappedY);
      maxX = Math.max(maxX, snappedX);
      maxY = Math.max(maxY, snappedY);
    }

    polygonCount += 1;
  }

  if (
    !Number.isFinite(minX) ||
    !Number.isFinite(minY) ||
    !Number.isFinite(maxX) ||
    !Number.isFinite(maxY)
  ) {
    minX = 0;
    minY = 0;
    maxX = TRICHRO_DESIGN_WIDTH;
    maxY = TRICHRO_DESIGN_HEIGHT;
  }

  return {
    quadVertices: createQuadVertices(
      Math.max(0, minX - padding),
      Math.max(0, minY - padding),
      Math.min(TRICHRO_DESIGN_WIDTH, maxX + padding),
      Math.min(TRICHRO_DESIGN_HEIGHT, maxY + padding),
    ),
    polygonCount,
    polygonVertices,
    polygonIndexData,
    polygonColors,
    polygonAltColors,
    isBackground: false,
    drawOutlines: scene.random.bool(config.outlineChance),
    gridBleedThrough: scene.random.bool(config.gridBleedThroughChance),
    polygonDetailData,
  };
}

function buildBackgroundLayer(): TrichroRenderLayer {
  return {
    quadVertices: createQuadVertices(0, 0, TRICHRO_DESIGN_WIDTH, TRICHRO_DESIGN_HEIGHT),
    polygonCount: 0,
    polygonVertices: new Float32Array(MAX_RENDER_VERTICES * 2),
    polygonIndexData: new Int32Array(MAX_RENDER_POLYGONS * 2),
    polygonColors: new Float32Array(MAX_RENDER_POLYGONS * 3),
    polygonAltColors: new Float32Array(MAX_RENDER_POLYGONS * 3),
    isBackground: true,
    drawOutlines: false,
    gridBleedThrough: false,
    polygonDetailData: new Int32Array(MAX_RENDER_POLYGONS),
  };
}

function generateRenderRandomValues(seed: number): Float32Array {
  const rng = DualHashRandom.fromSeed(seed);
  const values = new Float32Array(256);
  for (let i = 0; i < 256; i++) {
    values[i] = rng.dec();
  }
  return values;
}

function generateUvSpiralMap(
  scene: TrichroScene,
  config: Readonly<ResolvedRenderDataConfig>,
): Float32Array {
  const map = new Float32Array(256);
  const scale = config.uvSpiralMapScale;
  const { cellWidthPx, columns, rows } = scene.grid;
  const noiseStats = getNoiseStats(
    scene.noise,
    {
      cellSize: scale,
      columns: Math.ceil(TRICHRO_DESIGN_WIDTH / scale),
      rows: Math.ceil(TRICHRO_DESIGN_HEIGHT / scale),
      marginX: 0,
      marginY: 0,
      cellWidthPx: scale,
      cellHeightPx: scale,
    },
    scale,
  );
  let index = 0;
  for (
    let sampleX = cellWidthPx / 2;
    sampleX < TRICHRO_DESIGN_WIDTH && index < 256;
    sampleX += 4 * cellWidthPx
  ) {
    for (
      let sampleY = cellWidthPx / 2;
      sampleY < TRICHRO_DESIGN_HEIGHT && index < 256;
      sampleY += 4 * cellWidthPx
    ) {
      const raw = scene.noise.sample(sampleX / scale, sampleY / scale, 0);
      map[index] =
        noiseStats.max === noiseStats.min
          ? 0
          : (raw - noiseStats.min) / (noiseStats.max - noiseStats.min);
      index++;
    }
  }
  void columns;
  void rows;
  return map;
}

export function buildRenderData(
  scene: TrichroScene,
  params: Readonly<TrichroParams>,
): TrichroRenderData {
  const config = resolveTrichroConfig(params);
  const context = createTrichroMaterialBuildContext();
  return {
    backgroundColor: hexToRgba(scene.paletteState.background),
    backgroundHsl: hexToHsl(scene.paletteState.background),
    highlightColor: hexToHsl(scene.paletteState.stroke),
    lineColor: hexToHsl(scene.paletteState.line),
    gridWidth: scene.grid.cellWidthPx,
    gridMarginX: scene.grid.marginX,
    gridMarginY: scene.grid.marginY,
    randomValues: generateRenderRandomValues(config.renderData.structureSeed),
    uvSpiralMap: generateUvSpiralMap(scene, config.renderData),
    frameMargin:
      Math.max(scene.grid.marginX, scene.grid.marginY) > 10
        ? Math.max(scene.grid.marginX, scene.grid.marginY)
        : 0,
    layers: [
      buildBackgroundLayer(),
      ...scene.groups.map((group) =>
        buildLayerFromGroup(scene, group, config.renderData, config.material, context),
      ),
    ],
  };
}
