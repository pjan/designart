import type { TrichroPaletteState, TrichroParams } from './params.ts';
import {
  TRICHRO_DESIGN_HEIGHT,
  TRICHRO_DESIGN_WIDTH,
  type TrichroScene,
  type TrichroSceneGroup,
} from './scene.ts';
import { createRandomRoot, type RandomStream } from '$lib/random';
import { TRICHRO_RANDOM_STREAMS } from './random-streams.ts';
import { getNoiseStatsOverArea } from '$lib/scalarfield';
import { hexToHsl01, hexToRgba01, type Hsl01, type Rgba01 } from '$lib/color';
import {
  MAX_RENDER_POLYGONS,
  MAX_RENDER_VERTICES,
} from './render-limits.ts';
import {
  createMaterialNoiseCache,
  type MaterialNoiseCache,
} from '$lib/materials';
import { resolvePolygonHsl } from './material.ts';

type Rgba = Rgba01;
type Hsl = Hsl01;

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
  outlineChance: number,
  gridBleedThroughChance: number,
  materialConfig: Readonly<TrichroPaletteState>,
  cache: MaterialNoiseCache,
  layerRng: RandomStream,
  materialRng: RandomStream,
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

    const polygonColor = resolvePolygonHsl(polygon, group, scene, materialConfig, cache, materialRng);
    const polygonAltColor = resolvePolygonHsl(
      polygon,
      group,
      scene,
      materialConfig,
      cache,
      materialRng,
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
    drawOutlines: layerRng.percent(outlineChance),
    gridBleedThrough: layerRng.percent(gridBleedThroughChance),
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
  const rng = createRandomRoot(seed, { algorithm: 'trichro' })
    .stream(TRICHRO_RANDOM_STREAMS.renderUniforms);
  const values = new Float32Array(256);
  for (let i = 0; i < 256; i++) {
    values[i] = rng.next();
  }
  return values;
}

function generateUvSpiralMap(
  scene: TrichroScene,
  spiralMapScale: number,
): Float32Array {
  const map = new Float32Array(256);
  const scale = spiralMapScale;
  const { cellWidthPx } = scene.grid;
  const noiseStats = getNoiseStatsOverArea(
    scene.noise,
    TRICHRO_DESIGN_WIDTH,
    TRICHRO_DESIGN_HEIGHT,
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
  return map;
}

export function buildRenderData(
  scene: TrichroScene,
  params: Readonly<TrichroParams>,
  onProgress?: (phase: string) => void,
): TrichroRenderData {
  const cache = createMaterialNoiseCache();
  const lineRoot = createRandomRoot(params.line.seed, { algorithm: 'trichro' });
  const paletteRoot = createRandomRoot(params.palette.seed, { algorithm: 'trichro' });
  const layerRng = lineRoot.stream(TRICHRO_RANDOM_STREAMS.renderLayer);
  const materialRng = paletteRoot.stream(TRICHRO_RANDOM_STREAMS.renderMaterial);

  onProgress?.('Mapping textures');
  const uvSpiralMap = generateUvSpiralMap(scene, params.displacement.spiralMapScale);

  onProgress?.('Building layers');
  const layers: TrichroRenderLayer[] = [
    buildBackgroundLayer(),
    ...scene.groups.map((group) =>
      buildLayerFromGroup(
        scene,
        group,
        params.line.outlineChance,
        params.overlay.gridBleedThroughChance,
        params.palette,
        cache,
        layerRng,
        materialRng,
      ),
    ),
  ];

  return {
    backgroundColor: hexToRgba01(scene.paletteState.background) ?? [0, 0, 0, 1],
    backgroundHsl: hexToHsl01(scene.paletteState.background),
    highlightColor: hexToHsl01(scene.paletteState.stroke),
    lineColor: hexToHsl01(scene.paletteState.line),
    gridWidth: scene.grid.cellWidthPx,
    gridMarginX: scene.grid.marginX,
    gridMarginY: scene.grid.marginY,
    randomValues: generateRenderRandomValues(params.structure.seed),
    uvSpiralMap,
    frameMargin:
      Math.max(scene.grid.marginX, scene.grid.marginY) > 10
        ? Math.max(scene.grid.marginX, scene.grid.marginY)
        : 0,
    layers,
  };
}
