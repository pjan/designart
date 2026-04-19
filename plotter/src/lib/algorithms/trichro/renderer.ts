import type { TrichroParams } from './params.ts';
import { polygonCentroid, type PolygonFace } from './geometry.ts';
import {
  TRICHRO_DESIGN_HEIGHT,
  TRICHRO_DESIGN_WIDTH,
  type TrichroScene,
  type TrichroSceneGroup,
} from './scene.ts';
import { DualHashRandom } from './prng.ts';
import { getNoiseStats, type NoiseStats, type ValueNoise3D } from './noise.ts';

type Rgba = readonly [number, number, number, number];

const MAX_RENDER_POLYGONS = 64;
const MAX_RENDER_VERTICES = 64;
const QUAD_VERTEX_COUNT = 4;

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
  highlightColor: Rgba;
  lineColor: Rgba;
  strokeColor: Rgba;
  gridWidth: number;
  gridMarginX: number;
  gridMarginY: number;
  randomValues: Float32Array;
  uvSpiralMap: Float32Array;
  frameMargin: number;
  layers: TrichroRenderLayer[];
}

interface TrichroRenderBuildContext {
  paletteFieldNoiseStatsByTension: Map<number, NoiseStats>;
  lightnessNoiseStatsByScale: Map<number, NoiseStats>;
}

function hexToRgb(hex: string): readonly [number, number, number] {
  const match = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!match) return [0, 0, 0];
  const [, redHex = '00', greenHex = '00', blueHex = '00'] = match;
  return [parseInt(redHex, 16), parseInt(greenHex, 16), parseInt(blueHex, 16)];
}

function rgbToHex([red, green, blue]: readonly [number, number, number]): string {
  return `#${[red, green, blue]
    .map((value) => Math.max(0, Math.min(255, value)).toString(16).padStart(2, '0'))
    .join('')}`;
}

function hexToRgba(hex: string, alpha = 1): Rgba {
  const [red, green, blue] = hexToRgb(hex);
  return [red / 255, green / 255, blue / 255, alpha];
}

function hexToHsl3(hex: string): readonly [number, number, number] {
  return hexToHsl(hex);
}

function hexToHsl(hex: string): [number, number, number] {
  const [r, g, b] = hexToRgb(hex);
  const red = r / 255;
  const green = g / 255;
  const blue = b / 255;
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const lightness = (max + min) / 2;
  if (max === min) return [0, 0, lightness];
  const delta = max - min;
  const saturation = lightness > 0.5 ? delta / (2 - max - min) : delta / (max + min);
  let hue =
    max === red
      ? (green - blue) / delta + (green < blue ? 6 : 0)
      : max === green
        ? (blue - red) / delta + 2
        : (red - green) / delta + 4;
  hue /= 6;
  return [hue, saturation, lightness];
}

function hslToHex([h, s, l]: [number, number, number]): string {
  const hue2rgb = (p: number, q: number, t: number): number => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  if (s === 0) {
    const v = Math.round(l * 255);
    return rgbToHex([v, v, v]);
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return rgbToHex([
    Math.round(hue2rgb(p, q, h + 1 / 3) * 255),
    Math.round(hue2rgb(p, q, h) * 255),
    Math.round(hue2rgb(p, q, h - 1 / 3) * 255),
  ]);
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

// Per-cell, per-variant cache. Keeping the variant in the key prevents
// primary/alternate palette aliases from collapsing to the same shuffled field.
const paletteFieldCache = new Map<string, string[]>();

function pickPaletteColor(
  variant: string[],
  pos: [number, number],
  tension: number,
  noise: ValueNoise3D,
  context: TrichroRenderBuildContext,
): string {
  if (variant.length <= 1) return variant[0] ?? '';

  const divisionsX = TRICHRO_DESIGN_WIDTH / tension;
  const divisionsY = TRICHRO_DESIGN_HEIGHT / tension;
  const cellX = Math.floor(pos[0] / divisionsX);
  const cellY = Math.floor(pos[1] / divisionsY);
  const cacheKey = `${cellX}:${cellY}:${variant.join('|')}`;

  let cached = paletteFieldCache.get(cacheKey);
  if (!cached) {
    cached = [...variant];
    paletteFieldCache.set(cacheKey, cached);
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
  context: TrichroRenderBuildContext,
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

function resolvePolygonColor(
  polygon: PolygonFace,
  group: TrichroSceneGroup,
  scene: TrichroScene,
  params: Readonly<TrichroParams>,
  context: TrichroRenderBuildContext,
  useAlternateVariant = false,
): string {
  const centroid = polygonCentroid(polygon.points);
  const baseColor = resolveFrontColorAtPosition(
    scene,
    group,
    centroid,
    params,
    context,
    useAlternateVariant,
  );
  const hsl = hexToHsl(baseColor);

  // J32 — per-polygon lightness jitter via noise at centroid position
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

  // J31 — HSL-space label lightness offset
  const offsets =
    scene.useDiagonalLabelOffsets || params.palette.labelLightnessOffsetsMode === 'diagonal'
      ? DIAGONAL_LABEL_LIGHTNESS_OFFSETS
      : DEFAULT_LABEL_LIGHTNESS_OFFSETS;
  hsl[2] += offsets[polygon.label] ?? 0;

  // J31 — per-polygon random jitter on hue and lightness
  hsl[0] += scene.random.num(-0.01, 0.01);
  hsl[2] += scene.random.num(-0.01, 0.01);

  // J31 — clamp
  hsl[0] = Math.max(0, Math.min(1, hsl[0]));
  hsl[1] = Math.max(0, Math.min(1, hsl[1]));
  hsl[2] = Math.max(0.1, Math.min(0.81, hsl[2]));

  return hslToHex(hsl);
}

function createQuadVertices(minX: number, minY: number, maxX: number, maxY: number): Float32Array {
  return new Float32Array([minX, minY, maxX, minY, minX, maxY, maxX, maxY]);
}

function buildLayerFromGroup(
  scene: TrichroScene,
  group: TrichroSceneGroup,
  params: Readonly<TrichroParams>,
  context: TrichroRenderBuildContext,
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

    const polygonColor = hexToHsl3(resolvePolygonColor(polygon, group, scene, params, context));
    const polygonAltColor = hexToHsl3(
      resolvePolygonColor(polygon, group, scene, params, context, true),
    );
    polygonColors.set(polygonColor, polygonCount * 3);
    polygonAltColors.set(polygonAltColor, polygonCount * 3);
    polygonDetailData[polygonCount] = polygon.detail ?? 0;

    for (const [pointX, pointY] of polygon.points) {
      const snappedX = Math.round(pointX);
      const snappedY = Math.round(TRICHRO_DESIGN_HEIGHT - pointY);
      polygonVertices[vertexOffset * 2] = snappedX;
      polygonVertices[vertexOffset * 2 + 1] = snappedY;
      // polygonVertices[vertexOffset * 2] = pointX;
      // polygonVertices[vertexOffset * 2 + 1] = pointY;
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
    drawOutlines: scene.random.bool(params.line.outlineChance),
    gridBleedThrough: scene.random.bool(params.overlay.gridBleedThroughChance),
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

function generateUvSpiralMap(scene: TrichroScene, params: Readonly<TrichroParams>): Float32Array {
  const map = new Float32Array(256);
  const scale = params.displacement.uvSpiralMapScale;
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
  // suppress unused variable warnings — columns/rows used for grid context only
  void columns;
  void rows;
  return map;
}

export function buildRenderData(
  scene: TrichroScene,
  params: Readonly<TrichroParams>,
): TrichroRenderData {
  paletteFieldCache.clear();
  const context: TrichroRenderBuildContext = {
    paletteFieldNoiseStatsByTension: new Map(),
    lightnessNoiseStatsByScale: new Map(),
  };
  return {
    backgroundColor: hexToRgba(scene.paletteState.background),
    highlightColor: hexToRgba(scene.paletteState.stroke),
    lineColor: hexToRgba(scene.paletteState.line),
    strokeColor: hexToRgba(scene.paletteState.stroke),
    gridWidth: scene.grid.cellWidthPx,
    gridMarginX: scene.grid.marginX,
    gridMarginY: scene.grid.marginY,
    randomValues: generateRenderRandomValues(params.structure.seed),
    uvSpiralMap: generateUvSpiralMap(scene, params),
    frameMargin:
      Math.max(scene.grid.marginX, scene.grid.marginY) > 10
        ? Math.max(scene.grid.marginX, scene.grid.marginY)
        : 0,
    layers: [
      buildBackgroundLayer(),
      ...scene.groups.map((group) => buildLayerFromGroup(scene, group, params, context)),
    ],
  };
}

const VERTEX_SHADER_SOURCE = `#version 300 es
precision highp float;

uniform vec2 u_resolution;

in vec2 a_position;
out vec2 v_positionPx;

void main() {
  v_positionPx = a_position;
  vec2 clipSpacePosition = vec2(
    a_position.x / (u_resolution.x * 0.5) - 1.0,
    1.0 - a_position.y / (u_resolution.y * 0.5)
  );
  gl_Position = vec4(clipSpacePosition, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER_SOURCE = `#version 300 es
precision highp float;
precision highp int;

const int MAX_POLYGONS = ${MAX_RENDER_POLYGONS};
const int MAX_VERTICES = ${MAX_RENDER_VERTICES};
const float PI = 3.14159265359;
const float PIXEL_AA = 1.5;

uniform vec2 u_resolution;
uniform vec4 u_backgroundColor;
uniform vec4 u_highlightColor;
uniform vec4 u_lineColor;
uniform vec4 u_strokeColor;
uniform int u_numPolygons;
uniform vec2 u_polyVertices[MAX_VERTICES];
uniform ivec2 u_polyIndexData[MAX_POLYGONS];
uniform vec3 u_polyColors[MAX_POLYGONS];
uniform vec3 u_polyAltColors[MAX_POLYGONS];
uniform int u_polyDetailData[MAX_POLYGONS];
uniform int u_isBackground;
uniform int u_drawOutlines;
uniform int u_strokeBorder;
uniform int u_drawGrid;
uniform float u_seed;
uniform float u_shadingStrength;
uniform float u_lineContrast;
uniform float u_lineThickness;
uniform float u_gridWidth;
uniform float u_gridMarginX;
uniform float u_gridMarginY;
uniform float u_gridLineWeight;
uniform float u_gridDivisions;
uniform float u_gridBleedThrough;
uniform int u_enableWarpLayer;
uniform float u_uvWarpScale;
uniform float u_uvWarpStrength;
uniform int u_enableUvSpiralize;
uniform float u_uvSpiralizeScale;
uniform float u_uvSpiralizeStrength;
uniform int u_enablePaletteSwapWarp;
uniform float u_paletteSwapWarpScale;
uniform float u_paletteSwapNoiseOffset;
uniform float u_paletteSwapArmWidth;
uniform int u_waveNoiseMapEnabled;
uniform int u_waveWarpX;
uniform int u_waveWarpY;
uniform int u_waveOffAxisY;
uniform int u_waveOffAxisX;
uniform float u_waveWarpXMult;
uniform float u_waveWarpYMult;
uniform float u_waveWarpDivisor;
uniform int u_singlePaletteMode;
uniform int u_desaturate;
uniform float u_randomValues[256];
uniform float u_uvSpiralMap[256];
uniform float u_margin;

in vec2 v_positionPx;
out vec4 outColor;

float remap(float value, float a1, float b1, float a2, float b2) {
  return a2 + (b2 - a2) * ((value - a1) / max(0.0001, b1 - a1));
}

float aastep(float threshold, float value) {
  float afwidth = length(vec2(dFdx(value), dFdy(value))) * 0.70710678;
  return smoothstep(threshold - afwidth, threshold + afwidth, value);
}

float hue2rgb(float p, float q, float t) {
  if (t < 0.0) t += 1.0;
  if (t > 1.0) t -= 1.0;
  if (t < 1.0 / 6.0) return p + (q - p) * 6.0 * t;
  if (t < 1.0 / 2.0) return q;
  if (t < 2.0 / 3.0) return p + (q - p) * (2.0 / 3.0 - t) * 6.0;
  return p;
}

vec3 rgb2hsl(vec3 color) {
  float fmin = min(min(color.r, color.g), color.b);
  float fmax = max(max(color.r, color.g), color.b);
  float delta = fmax - fmin;
  vec3 hsl = vec3(0.0);
  hsl.z = (fmax + fmin) * 0.5;

  if (delta > 0.0) {
    hsl.y = hsl.z > 0.5 ? delta / (2.0 - fmax - fmin) : delta / max(0.0001, fmax + fmin);
    float deltaR = (((fmax - color.r) / 6.0) + (delta * 0.5)) / delta;
    float deltaG = (((fmax - color.g) / 6.0) + (delta * 0.5)) / delta;
    float deltaB = (((fmax - color.b) / 6.0) + (delta * 0.5)) / delta;

    if (color.r == fmax) {
      hsl.x = deltaB - deltaG;
    } else if (color.g == fmax) {
      hsl.x = (1.0 / 3.0) + deltaR - deltaB;
    } else {
      hsl.x = (2.0 / 3.0) + deltaG - deltaR;
    }

    if (hsl.x < 0.0) hsl.x += 1.0;
    if (hsl.x > 1.0) hsl.x -= 1.0;
  }

  return hsl;
}

vec3 hsl2rgb(vec3 hsl) {
  if (hsl.y == 0.0) return vec3(hsl.z);

  float q = hsl.z < 0.5 ? hsl.z * (1.0 + hsl.y) : hsl.z + hsl.y - hsl.z * hsl.y;
  float p = 2.0 * hsl.z - q;
  return vec3(
    hue2rgb(p, q, hsl.x + 1.0 / 3.0),
    hue2rgb(p, q, hsl.x),
    hue2rgb(p, q, hsl.x - 1.0 / 3.0)
  );
}

vec3 mod289(vec3 x) {
  return x - floor(x * (1.0 / 289.0)) * 289.0;
}

vec2 mod289(vec2 x) {
  return x - floor(x * (1.0 / 289.0)) * 289.0;
}

vec3 permute(vec3 x) {
  return mod289(((x * 34.0) + 10.0) * x);
}

float snoise2D(vec2 v) {
  const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
  vec2 i  = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod289(i);
  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
  m = m * m;
  m = m * m;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
  vec3 g;
  g.x  = a0.x  * x0.x  + h.x  * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}

float noise2d(vec2 v) {
  return snoise2D(v);
}

float fbm(vec2 v, int octaves, float frequency, float amplitude) {
  float total = 0.0;
  float maxAmplitude = 0.0;
  for (int i = 0; i < octaves; i++) {
    total += snoise2D(v * frequency) * amplitude;
    maxAmplitude += amplitude;
    frequency *= 2.0;
    amplitude *= 0.5;
  }
  return total / maxAmplitude;
}

bool isIntersecting(vec2 point, vec2 p1, vec2 p2) {
  if (p1.y == p2.y) return false;
  if (p1.y > point.y && p2.y > point.y) return false;
  if (p1.y < point.y && p2.y < point.y) return false;
  float intersectionX = p1.x + (point.y - p1.y) * (p2.x - p1.x) / (p2.y - p1.y);
  return intersectionX > point.x;
}

float pointLineSegSdf(vec2 point, vec2 a, vec2 b) {
  vec2 pa = point - a;
  vec2 ba = b - a;
  float t = clamp(dot(pa, ba) / max(dot(ba, ba), 0.0001), 0.0, 1.0);
  return length(pa - ba * t);
}

vec2 warpUvSimple(vec2 uvPx) {
  float warpStrength = 80.0 * u_uvWarpStrength;
  vec2 warpSpread = vec2(max(0.01, u_uvWarpScale));
  vec2 warpOffset = vec2(
    remap(u_randomValues[1], 0.0, 1.0, -2000.0, 2000.0),
    remap(u_randomValues[2], 0.0, 1.0, -2000.0, 2000.0)
  );
  float noiseMask = snoise2D((uvPx / warpSpread + warpOffset) / 260.0) + 0.2;
  float noiseMask2 = snoise2D((uvPx / warpSpread + warpOffset) / 650.0);
  float noiseWarped = snoise2D(vec2(uvPx.x / 30.0 * noiseMask2, uvPx.y / 1200.0 * noiseMask));
  float noiseWarped2 = snoise2D(vec2(uvPx.x / 300.0 * noiseMask2, uvPx.y / 1200.0 * noiseMask));
  float result = (noiseWarped * noiseWarped2) * clamp(noiseMask, 0.0, 10.0);
  return uvPx + vec2(result * warpStrength);
}

vec2 warpChoice(vec2 uvPx) {
  vec2 result = uvPx;
  if (u_isBackground == 0) {
    result += fbm(uvPx, 2, 0.004, 1.0) * 2.0;
  }
  if (u_enableWarpLayer == 0) return result;
  return warpUvSimple(result);
}

vec2 rotateUvs(vec2 uv, vec2 lensCenter, float lensRadius, float rotation) {
  if (u_isBackground == 1) return uv;
  vec2 translated = uv - lensCenter;
  float dist = length(translated);
  float normalizedDist = dist / lensRadius;
  if (normalizedDist > 1.0) return uv;
  float angle = rotation * pow(1.0 - normalizedDist, 3.0);
  mat2 rot = mat2(cos(angle), -sin(angle), sin(angle), cos(angle));
  return (rot * translated) + lensCenter;
}

vec2 spiralizeUv(vec2 uvPx) {
  if (u_enableUvSpiralize == 0) return uvPx;

  int count = 0;
  for (float x = u_gridWidth / 2.0; x < u_resolution.x; x += u_gridWidth * 4.0) {
    for (float y = u_gridWidth / 2.0; y < u_resolution.y; y += u_gridWidth * 4.0) {
      vec2 pos = vec2(x + u_gridMarginX + u_gridWidth / 2.0, y + u_gridMarginY + u_gridWidth / 2.0);
      float lookup = u_uvSpiralMap[count];
      if (lookup > 0.625) {
        float radius = remap(u_randomValues[count + 2], 0.0, 1.0, u_gridWidth * 2.0, u_gridWidth * 6.0) * u_uvSpiralizeScale;
        float strength = remap(u_randomValues[count + 6], 0.0, 1.0, -6.0, 6.0) * u_uvSpiralizeStrength;
        uvPx = rotateUvs(uvPx, pos, radius, strength);
      }
      count++;
      if (count >= 256) break;
    }
    if (count >= 256) break;
  }
  return uvPx;
}

vec2 pinchUv(vec2 uvPx) {
  vec2 center = vec2(u_resolution.x * 0.5, u_resolution.y * 0.5);
  vec2 toCenter = center - uvPx;
  float distanceToCenter = length(toCenter);
  float influence = remap(pow(distanceToCenter, 1.35), 0.0, u_resolution.y * 0.5, 0.001, 0.0);
  return uvPx - toCenter * influence;
}

vec2 lightBend(vec2 uvPx) {
  if (u_isBackground == 1) return uvPx;

  vec2 warpOffset = vec2(
    remap(u_randomValues[18], 0.0, 1.0, -1000.0, 1000.0),
    remap(u_randomValues[19], 0.0, 1.0, -1000.0, 1000.0)
  );
  vec2 warpOffset2 = vec2(
    remap(u_randomValues[20], 0.0, 1.0, -10.0, 10.0),
    remap(u_randomValues[21], 0.0, 1.0, -10.0, 10.0)
  );
  vec2 position = (uvPx + warpOffset) / 10000.0;
  float direction = snoise2D(position * 4.0 + warpOffset2) * (2.0 * PI);
  vec2 vector = vec2(cos(direction), sin(direction));
  float bendAmount = u_randomValues[22] * 2.0;
  return uvPx + (position + vector * bendAmount);
}

vec2 waveUv(vec2 uvPx) {
  if (u_isBackground == 1) return uvPx;
  if (u_waveWarpX == 0 && u_waveWarpY == 0 && u_waveOffAxisX == 0 && u_waveOffAxisY == 0) {
    return uvPx;
  }

  float lookupRemap = remap(u_randomValues[10], 0.0, 1.0, -1000.0, 1000.0);
  float influence = clamp(snoise2D((uvPx + lookupRemap) / 1000.0), 0.0, 1.0);
  if (u_waveNoiseMapEnabled == 0) {
    influence = 0.9 + influence * 0.1;
  }
  float strength = (u_gridWidth / (max(0.0001, u_waveWarpDivisor) * PI) - 2.0) * influence;
  float sinX = sin(u_waveWarpXMult * PI * ((uvPx.x - u_gridMarginX) / max(1.0, u_gridWidth))) * strength;
  float sinY = sin(u_waveWarpYMult * PI * ((uvPx.y - u_gridMarginY) / max(1.0, u_gridWidth))) * strength;
  vec2 result = uvPx;
  if (u_waveWarpX == 1) result.x = uvPx.x + sinX;
  if (u_waveWarpY == 1) result.y = uvPx.y + sinY;
  if (u_waveOffAxisY == 1) result.y = uvPx.y + sinX;
  if (u_waveOffAxisX == 1) result.x = uvPx.x + sinY;
  return result;
}

float getPaletteSwapMask(vec2 uvPx) {
  if (u_enablePaletteSwapWarp == 0) return 0.0;

  float warpOffset = remap(u_randomValues[10], 0.0, 1.0, -10000.0, 10000.0);
  float noiseOffset = u_paletteSwapNoiseOffset * 100.0;
  float warpScale = max(0.0001, u_paletteSwapWarpScale);
  float noiseMult = snoise2D((uvPx + warpOffset) / 60.0 * warpScale);
  float noiseMult2 = snoise2D((uvPx + warpOffset) / (60.0 + noiseOffset) * warpScale);
  float warpOffsetNoise = noiseMult * noiseMult2;
  warpOffsetNoise = smoothstep(0.0, u_paletteSwapArmWidth, warpOffsetNoise);
  float result = aastep(0.01, warpOffsetNoise);
  return 1.0 - result;
}

vec3 addMarksAndScratches(vec2 uvPx, vec3 color, int offset) {
  float warpOffset = remap(u_randomValues[offset + 26], 0.0, 1.0, 0.1, 0.15);
  float warpSpread = remap(u_randomValues[offset + 1], 0.0, 1.0, 20.0, 30.0);
  vec2 warpOffsetOffsets = vec2(
    remap(u_randomValues[offset + 24], 0.0, 1.0, -100.0, 100.0),
    remap(u_randomValues[offset + 28], 0.0, 1.0, -100.0, 100.0)
  );
  float warpSlide = -2.7;
  float spreadInfluence = remap(u_randomValues[offset + 27], 0.0, 1.0, 40.0, 50.0);
  float warpOffsetNoiseInfluence = snoise2D((uvPx + warpOffsetOffsets) / warpSpread / spreadInfluence) - warpSlide;
  vec2 uvOffset = uvPx * warpOffsetNoiseInfluence;
  float warpOffsetNoise = snoise2D(
    (uvOffset + remap(u_randomValues[offset + 25], 0.0, 1.0, -100.0, 100.0)) / warpSpread
  ) - warpOffset - (warpSlide * 0.5);
  vec3 colorLerp = mix(u_highlightColor.rgb, color, 0.1);
  return mix(colorLerp, color, aastep(0.025, warpOffsetNoise));
}

vec3 noisePass(vec2 uvPx, vec3 color, float influence, int indexOffset) {
  vec2 offsetUv = uvPx + remap(u_randomValues[10 + indexOffset], 0.0, 1.0, 1.0, 1000000.0);
  float noiseMask = smoothstep(0.0, 0.3, fbm(offsetUv, 3, 0.01, 1.0));
  float noiseMaskLarge = smoothstep(0.0, 0.1, fbm(offsetUv, 7, 0.04, 1.0));
  float bigMask = noiseMask * noiseMaskLarge;
  float genericNoiseDivisor = 4.0;
  float lumDarkDivisor = u_isBackground == 1 ? 40.0 : 35.0;
  float lumLightDivisor = u_isBackground == 1 ? 30.0 : 20.0;
  float subtleDark = fbm(offsetUv, 10, 0.004, 0.01) / lumDarkDivisor;
  float subtleLight = fbm(offsetUv, 12, 0.003, 0.01) / lumLightDivisor;
  float detailDark = (fbm(offsetUv, 5, 0.01, 0.00001) * bigMask) / 20.0;
  float detailLight = (fbm(offsetUv, 8, 0.02, 0.00001) * bigMask) / 25.0;
  float noisyLight = aastep(0.4, fbm(offsetUv, 4, 0.28, 1.0)) / 11.0;
  float noisyDark = aastep(0.4, fbm(offsetUv, 4, 0.24, 1.0)) / 15.0;
  float genericLight = aastep(0.6, fbm(offsetUv, 6, 0.35, 1.0)) / genericNoiseDivisor;
  float genericDark = aastep(0.6, fbm(offsetUv, 12, 0.33, 1.0)) / (genericNoiseDivisor * 2.0);
  float luminanceShift = 0.0;
  luminanceShift -= subtleDark;
  luminanceShift -= subtleLight;
  luminanceShift -= detailDark;
  luminanceShift += detailLight;
  luminanceShift += noisyLight;
  // luminanceShift -= noisyDark;
  luminanceShift += genericLight;
  // luminanceShift -= genericDark;
  float saturationShift = subtleDark * 0.5;
  vec3 colorHsl = rgb2hsl(color);
  colorHsl.y += saturationShift;
  colorHsl.z += luminanceShift;
  vec3 bgHsl = rgb2hsl(u_backgroundColor.rgb);
  vec3 noisyBackground = vec3(bgHsl.x, bgHsl.y + saturationShift, bgHsl.z + luminanceShift);
  float nastyMarksMoiseMask = smoothstep(0.4, 0.41, fbm(offsetUv, 20, 0.005 * noiseMask, 0.0001));
  float nastyMarks = aastep(-0.54, fbm(offsetUv * nastyMarksMoiseMask, 12, 0.04, 0.001) * nastyMarksMoiseMask);
  return mix(hsl2rgb(noisyBackground), hsl2rgb(colorHsl), clamp(nastyMarks, 0.8, 1.0));
}

vec3 drawGridLines(
  vec2 uvPx,
  vec3 color,
  float gridDivisions,
  float brightness,
  bool bleedThrough,
  float _edgeDistance,
  float _faceCoverage,
  float _linePresence
) {
  if (u_drawGrid == 0) return color;

  brightness = 1.05 - brightness;
  float intensity = (bleedThrough || u_isBackground == 1) ? 0.28 : 0.42;
  vec2 pos = uvPx - vec2(u_gridMarginX, u_gridMarginY) + u_gridLineWeight;
  float lineWeightNoise = snoise2D((pos + u_randomValues[10]) / 50.0) * 0.07;
  float motionNoise = snoise2D((pos + u_randomValues[12]) / 90.0) * 0.3;
  pos += motionNoise;
  float opacityNoise = clamp(snoise2D(pos + u_randomValues[13]) * 0.25, -1.0, 0.1);
  float offsetNoise = snoise2D((pos + u_randomValues[11]) / 20.0) * 0.1;
  pos += offsetNoise;
  float borderDist = min(min(uvPx.x, u_resolution.x - uvPx.x), min(uvPx.y, u_resolution.y - uvPx.y));
  float lineDist = min(mod(pos.x, u_gridWidth / gridDivisions), mod(pos.y, u_gridWidth / gridDivisions));
  float lineWeight = u_gridLineWeight - lineWeightNoise;
  float borderWarp = (snoise2D((pos + u_randomValues[15]) / 50.0) - 1.0) * 40.0;
  float edgeFactor = smoothstep(30.0 - borderWarp, 10.0, borderDist);
  float colorLerp = remap(
    edgeFactor,
    0.0,
    1.0,
    clamp(0.6 + lineWeightNoise - opacityNoise + intensity + brightness, 0.0, 1.0),
    1.0
  );
  vec3 lineMix = rgb2hsl(mix(u_lineColor.rgb, hsl2rgb(color), colorLerp));
  float lineFactor = aastep(lineWeight * 2.0, lineDist);
  return rgb2hsl(mix(hsl2rgb(lineMix), hsl2rgb(color), lineFactor));
}

vec3 adjustContrast(vec3 color, float factor) {
  return (color - 0.5) * factor + 0.5;
}

vec3 desaturateColor(vec3 color, float factor) {
  float gray = dot(color, vec3(0.299, 0.587, 0.114));
  return mix(color, vec3(gray), factor);
}

vec3 postProcess(vec3 color) {
  if (u_desaturate == 1) {
    vec3 newColor = desaturateColor(color, 0.98);
    newColor = adjustContrast(newColor, 1.2);
    vec3 lumClamp = rgb2hsl(newColor);
    lumClamp = clamp(lumClamp, 0.0, 1.0);
    lumClamp.z = remap(lumClamp.z, 0.0, 1.0, 0.1, 0.95);
    return hsl2rgb(lumClamp);
  }

  return adjustContrast(color, 1.025);
}

vec4 mainRender(vec2 screenUv) {
  vec2 uv = warpChoice(screenUv);
  vec2 px = vec2(1.0) * PIXEL_AA;
  uv = spiralizeUv(uv);
  uv = pinchUv(uv);
  uv = lightBend(uv);
  uv = waveUv(uv);

  float nearestEdgeDist = 1e20;
  float prevPolygonDist = 1e20;
  float nearestNeighborDist = 1e20;
  float minSelfDist = 1e20;
  float currDist = 1e20;
  float alphaBlend = 0.0;
  int nearestEdgeIndex = -1;
  int nearestNeighborIndex = -1;
  int insidePolyIndex = -1;
  const float distanceThreshold = 1.0 / 9.0;

  for (int polygonIndex = 0; polygonIndex < MAX_POLYGONS; polygonIndex += 1) {
    if (polygonIndex >= u_numPolygons) break;

    ivec2 polygonMeta = u_polyIndexData[polygonIndex];
    int offset = polygonMeta.x;
    int vertexCount = polygonMeta.y;
    int intersections = 0;
    currDist = 1e20;

    for (int vertexIndex = 0; vertexIndex < MAX_VERTICES; vertexIndex += 1) {
      if (vertexIndex >= vertexCount) break;
      int currentIndex = offset + vertexIndex;
      int nextIndex = offset + ((vertexIndex + 1) % vertexCount);
      vec2 lineStart = u_polyVertices[currentIndex];
      vec2 lineEnd = u_polyVertices[nextIndex];
      currDist = min(currDist, pointLineSegSdf(uv, lineStart, lineEnd));
      if (isIntersecting(uv, lineStart, lineEnd)) {
        intersections += 1;
      }
    }

    if ((intersections % 2) == 1) {
      insidePolyIndex = polygonIndex;
      minSelfDist = currDist;
    }

    if (currDist < nearestEdgeDist + distanceThreshold) {
      prevPolygonDist = nearestEdgeDist;
      nearestNeighborIndex = nearestEdgeIndex;
      nearestEdgeDist = currDist;
      nearestEdgeIndex = polygonIndex;
    } else if (currDist < nearestNeighborDist) {
      nearestNeighborDist = currDist;
      nearestNeighborIndex = polygonIndex;
    }
  }

  vec3 bgHsl = rgb2hsl(u_backgroundColor.rgb);
  vec3 currentColor = insidePolyIndex >= 0 ? u_polyColors[insidePolyIndex] : bgHsl;
  vec3 edgeColor = nearestEdgeIndex >= 0 ? u_polyColors[nearestEdgeIndex] : bgHsl;
  vec3 neighborColor = nearestNeighborIndex >= 0 ? u_polyColors[nearestNeighborIndex] : bgHsl;
  vec3 currentColorAlt = insidePolyIndex >= 0 ? u_polyAltColors[insidePolyIndex] : bgHsl;
  vec3 edgeColorAlt = nearestEdgeIndex >= 0 ? u_polyAltColors[nearestEdgeIndex] : bgHsl;
  vec3 neighborColorAlt = nearestNeighborIndex >= 0 ? u_polyAltColors[nearestNeighborIndex] : bgHsl;
  float offsetWarp = getPaletteSwapMask(screenUv);
  float currentSwap = offsetWarp;
  float neighborSwap = clamp(offsetWarp * 0.85 + noise2d((screenUv + u_seed * 11.0) / 180.0) * 0.08, 0.0, 0.5);
  currentColor = rgb2hsl(mix(hsl2rgb(currentColor), hsl2rgb(currentColorAlt), currentSwap));
  edgeColor = rgb2hsl(mix(hsl2rgb(edgeColor), hsl2rgb(edgeColorAlt), neighborSwap));
  neighborColor = rgb2hsl(mix(hsl2rgb(neighborColor), hsl2rgb(neighborColorAlt), neighborSwap));

  bool skipPolyDraw = insidePolyIndex >= 0 && u_polyDetailData[insidePolyIndex] == 3;
  if (skipPolyDraw) {
    currentColor = bgHsl;
  }

  vec3 color = currentColor;
  bool isInsidePoly = insidePolyIndex > -1;
  const float sdfBlendDist = 0.1;
  float lineWeight = u_lineThickness + ((snoise2D(uv / 60.0) + 0.5) * 0.2);
  float lineFactor = aastep(lineWeight, nearestEdgeDist);

  if (u_isBackground == 1 || u_numPolygons == 0) {
    color = bgHsl;
    alphaBlend = 1.0;
  } else if (isInsidePoly) {
    alphaBlend = 1.0;
    float dist = prevPolygonDist > (nearestEdgeDist + sdfBlendDist) ? sdfBlendDist : minSelfDist;
    float colorBlend = clamp(aastep(sdfBlendDist, dist), 0.0, 1.0);
    color = rgb2hsl(mix(hsl2rgb(edgeColor), hsl2rgb(currentColor), colorBlend));
  } else {
    color = edgeColor;
    alphaBlend = aastep(-(u_drawOutlines == 1 ? 1.0 - lineFactor : px.y * PIXEL_AA), -nearestEdgeDist);
  }

  if (u_drawOutlines == 1 && u_numPolygons > 0) {
    float lineLerp = clamp(u_lineContrast + snoise2D(uv / 0.2) * 0.15, 0.0, 1.0);
    vec3 lineMix = rgb2hsl(mix(hsl2rgb(color), u_lineColor.rgb, lineLerp));
    color = rgb2hsl(mix(hsl2rgb(color), hsl2rgb(lineMix), 1.0 - lineFactor));
  }

  if (alphaBlend <= 0.0) {
    return vec4(0.0);
  }

  if (u_margin > 0.0) {
    float marginLinePos = u_margin + (u_lineThickness * 2.0);
    if (u_strokeBorder == 1) {
      if (screenUv.x < marginLinePos || screenUv.x > u_resolution.x - marginLinePos ||
          screenUv.y < marginLinePos || screenUv.y > u_resolution.y - marginLinePos) {
        color = rgb2hsl(mix(u_backgroundColor.rgb, u_lineColor.rgb, u_lineContrast + 0.2));
      }
    }
    if (screenUv.x < u_margin || screenUv.x > u_resolution.x - u_margin ||
        screenUv.y < u_margin || screenUv.y > u_resolution.y - u_margin) {
      color = bgHsl;
    }
  } else if (u_strokeBorder == 1) {
    float borderDist = min(min(screenUv.x, u_resolution.x - screenUv.x), min(screenUv.y, u_resolution.y - screenUv.y));
    float borderLinePos = 1.0 + (u_lineThickness * 2.0);
    if (borderDist < borderLinePos) {
      color = mix(bgHsl, rgb2hsl(u_lineColor.rgb), u_lineContrast + 0.2);
    }
  }

  float shadeWarp = snoise2D(screenUv / 150.0) * 8.0;
  float shadeFactor = minSelfDist == 1e20 ? 0.0 : minSelfDist;
  float innerShadeFactor = u_isBackground == 1 ? 0.0 : smoothstep(30.0, 0.0, shadeFactor + shadeWarp);
  float innerShadeFactorEdges = u_isBackground == 1 ? 0.0 : smoothstep(10.0, 0.0, shadeFactor + (shadeWarp / 1.2));
  float innerShadeComposite = max(innerShadeFactor * 0.1, innerShadeFactorEdges * 0.13) * u_shadingStrength;
  color = vec3(
    color.x,
    color.y - 0.025 + (innerShadeComposite * 0.02),
    color.z - innerShadeComposite + (u_shadingStrength * 0.05)
  );

  for (int scratchPass = 0; scratchPass < 3; scratchPass++) {
    if (u_isBackground == 0 && !skipPolyDraw) {
      color = rgb2hsl(addMarksAndScratches(screenUv, hsl2rgb(color), scratchPass + 3));
    }
  }

  bool gridBleedThroughEnabled = u_gridBleedThrough >= 0.5 || skipPolyDraw;
  if (u_drawGrid == 1) {
    if (u_gridDivisions >= 1.0) {
      color = drawGridLines(screenUv, color, 1.0, 1.0, gridBleedThroughEnabled, 0.0, 0.0, 0.0);
    }
    if (u_gridDivisions >= 2.0) {
      color = drawGridLines(screenUv, color, 2.0, 0.89, gridBleedThroughEnabled, 0.0, 0.0, 0.0);
    }
    if (u_gridDivisions >= 3.0) {
      color = drawGridLines(screenUv, color, 4.0, 0.84, gridBleedThroughEnabled, 0.0, 0.0, 0.0);
    }
  }

  color = rgb2hsl(noisePass(screenUv, hsl2rgb(color), min(1.0, max(0.1, minSelfDist)), max(0, insidePolyIndex)));
  return mix(vec4(hsl2rgb(color), 0.0), vec4(hsl2rgb(color), 1.0), alphaBlend);
}

float randomNonDet(vec2 st) {
  return fract(sin(dot(st.xy, vec2(12.9898, 78.233))) * 43758.5453123);
}

void main() {
  const vec2 H2 = vec2(0.56984029, 0.75487767);
  vec2 screenUv = v_positionPx;
  const float samples = 6.0;
  vec4 sumColor = vec4(0.0);
  vec2 d0 = vec2(randomNonDet(screenUv), randomNonDet(screenUv + 1.0));

  for (float sampleIndex = 0.0; sampleIndex < samples; sampleIndex += 1.0) {
    vec2 d = fract(sampleIndex * H2 + d0) - 0.5;
    vec4 sampleColor = mainRender(screenUv + d * PIXEL_AA);
    sampleColor.rgb *= aastep(0.5, sampleColor.a);
    sumColor += sampleColor;
  }

  vec4 averageColor = sumColor / samples;
  if (averageColor.a <= 0.01) {
    discard;
  }

  averageColor.rgb /= averageColor.a;
  float gammaRemap = u_desaturate == 1 ? 0.95 : 1.05;
  vec4 result = vec4(pow(clamp(averageColor, 0.0, 1.0), vec4(1.0 / gammaRemap)));
  outColor = vec4(clamp(postProcess(result.rgb), 0.0, 1.0), clamp(result.a, 0.0, 1.0));
}
`;

function compileShader(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) {
    throw new Error('Failed to create Trichro shader');
  }
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(shader) ?? 'unknown shader error';
    gl.deleteShader(shader);
    throw new Error(`Failed to compile Trichro shader: ${info}`);
  }
  return shader;
}

function createProgram(gl: WebGL2RenderingContext): WebGLProgram {
  const vertexShader = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_SOURCE);
  const fragmentShader = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SOURCE);
  const program = gl.createProgram();
  if (!program) {
    gl.deleteShader(vertexShader);
    gl.deleteShader(fragmentShader);
    throw new Error('Failed to create Trichro WebGL program');
  }

  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fragmentShader);
  gl.linkProgram(program);
  gl.deleteShader(vertexShader);
  gl.deleteShader(fragmentShader);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const info = gl.getProgramInfoLog(program) ?? 'unknown link error';
    gl.deleteProgram(program);
    throw new Error(`Failed to link Trichro WebGL program: ${info}`);
  }

  return program;
}

export class TrichroWebGLRenderer {
  readonly canvas: HTMLCanvasElement;
  readonly gl: WebGL2RenderingContext;
  readonly #program: WebGLProgram;
  readonly #buffer: WebGLBuffer;
  readonly #positionLocation: number;
  readonly #resolutionUniform: WebGLUniformLocation;
  readonly #backgroundUniform: WebGLUniformLocation;
  readonly #highlightUniform: WebGLUniformLocation;
  readonly #lineColorUniform: WebGLUniformLocation;
  readonly #strokeColorUniform: WebGLUniformLocation | null;
  readonly #numPolygonsUniform: WebGLUniformLocation;
  readonly #polyVerticesUniform: WebGLUniformLocation;
  readonly #polyIndexDataUniform: WebGLUniformLocation;
  readonly #polyColorsUniform: WebGLUniformLocation;
  readonly #polyAltColorsUniform: WebGLUniformLocation;
  readonly #isBackgroundUniform: WebGLUniformLocation;
  readonly #drawOutlinesUniform: WebGLUniformLocation;
  readonly #strokeBorderUniform: WebGLUniformLocation;
  readonly #drawGridUniform: WebGLUniformLocation;
  readonly #seedUniform: WebGLUniformLocation;
  readonly #shadingUniform: WebGLUniformLocation;
  readonly #lineContrastUniform: WebGLUniformLocation;
  readonly #lineThicknessUniform: WebGLUniformLocation;
  readonly #gridWidthUniform: WebGLUniformLocation;
  readonly #gridMarginXUniform: WebGLUniformLocation;
  readonly #gridMarginYUniform: WebGLUniformLocation;
  readonly #gridLineWeightUniform: WebGLUniformLocation;
  readonly #gridDivisionsUniform: WebGLUniformLocation;
  readonly #gridBleedThroughUniform: WebGLUniformLocation;
  readonly #enableWarpUniform: WebGLUniformLocation;
  readonly #uvWarpScaleUniform: WebGLUniformLocation;
  readonly #uvWarpStrengthUniform: WebGLUniformLocation;
  readonly #enableSpiralUniform: WebGLUniformLocation;
  readonly #spiralScaleUniform: WebGLUniformLocation;
  readonly #spiralStrengthUniform: WebGLUniformLocation;
  readonly #enablePaletteSwapUniform: WebGLUniformLocation;
  readonly #paletteSwapScaleUniform: WebGLUniformLocation;
  readonly #paletteSwapNoiseUniform: WebGLUniformLocation;
  readonly #paletteSwapArmUniform: WebGLUniformLocation;
  readonly #waveNoiseMapUniform: WebGLUniformLocation;
  readonly #waveWarpXUniform: WebGLUniformLocation;
  readonly #waveWarpYUniform: WebGLUniformLocation;
  readonly #waveOffAxisYUniform: WebGLUniformLocation;
  readonly #waveOffAxisXUniform: WebGLUniformLocation;
  readonly #waveWarpXMultUniform: WebGLUniformLocation;
  readonly #waveWarpYMultUniform: WebGLUniformLocation;
  readonly #waveWarpDivisorUniform: WebGLUniformLocation;
  readonly #singlePaletteUniform: WebGLUniformLocation | null;
  readonly #desaturateUniform: WebGLUniformLocation;
  readonly #randomValuesUniform: WebGLUniformLocation;
  readonly #uvSpiralMapUniform: WebGLUniformLocation;
  readonly #polyDetailDataUniform: WebGLUniformLocation;
  readonly #marginUniform: WebGLUniformLocation;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      depth: false,
      preserveDrawingBuffer: true,
      // premultipliedAlpha: false,
    });
    if (gl && 'drawingBufferColorSpace' in gl) {
      (gl as WebGL2RenderingContext & { drawingBufferColorSpace: string }).drawingBufferColorSpace =
        'display-p3';
    }
    if (!gl) {
      throw new Error('Trichro requires WebGL2');
    }

    this.gl = gl;
    this.#program = createProgram(gl);
    const buffer = gl.createBuffer();
    if (!buffer) {
      gl.deleteProgram(this.#program);
      throw new Error('Failed to create Trichro vertex buffer');
    }
    this.#buffer = buffer;

    this.#positionLocation = gl.getAttribLocation(this.#program, 'a_position');
    this.#resolutionUniform = this.#requireUniform('u_resolution');
    this.#backgroundUniform = this.#requireUniform('u_backgroundColor');
    this.#highlightUniform = this.#requireUniform('u_highlightColor');
    this.#lineColorUniform = this.#requireUniform('u_lineColor');
    this.#strokeColorUniform = this.#getOptionalUniform('u_strokeColor');
    this.#numPolygonsUniform = this.#requireUniform('u_numPolygons');
    this.#polyVerticesUniform = this.#requireUniform('u_polyVertices[0]');
    this.#polyIndexDataUniform = this.#requireUniform('u_polyIndexData[0]');
    this.#polyColorsUniform = this.#requireUniform('u_polyColors[0]');
    this.#polyAltColorsUniform = this.#requireUniform('u_polyAltColors[0]');
    this.#isBackgroundUniform = this.#requireUniform('u_isBackground');
    this.#drawOutlinesUniform = this.#requireUniform('u_drawOutlines');
    this.#strokeBorderUniform = this.#requireUniform('u_strokeBorder');
    this.#drawGridUniform = this.#requireUniform('u_drawGrid');
    this.#seedUniform = this.#requireUniform('u_seed');
    this.#shadingUniform = this.#requireUniform('u_shadingStrength');
    this.#lineContrastUniform = this.#requireUniform('u_lineContrast');
    this.#lineThicknessUniform = this.#requireUniform('u_lineThickness');
    this.#gridWidthUniform = this.#requireUniform('u_gridWidth');
    this.#gridMarginXUniform = this.#requireUniform('u_gridMarginX');
    this.#gridMarginYUniform = this.#requireUniform('u_gridMarginY');
    this.#gridLineWeightUniform = this.#requireUniform('u_gridLineWeight');
    this.#gridDivisionsUniform = this.#requireUniform('u_gridDivisions');
    this.#gridBleedThroughUniform = this.#requireUniform('u_gridBleedThrough');
    this.#enableWarpUniform = this.#requireUniform('u_enableWarpLayer');
    this.#uvWarpScaleUniform = this.#requireUniform('u_uvWarpScale');
    this.#uvWarpStrengthUniform = this.#requireUniform('u_uvWarpStrength');
    this.#enableSpiralUniform = this.#requireUniform('u_enableUvSpiralize');
    this.#spiralScaleUniform = this.#requireUniform('u_uvSpiralizeScale');
    this.#spiralStrengthUniform = this.#requireUniform('u_uvSpiralizeStrength');
    this.#enablePaletteSwapUniform = this.#requireUniform('u_enablePaletteSwapWarp');
    this.#paletteSwapScaleUniform = this.#requireUniform('u_paletteSwapWarpScale');
    this.#paletteSwapNoiseUniform = this.#requireUniform('u_paletteSwapNoiseOffset');
    this.#paletteSwapArmUniform = this.#requireUniform('u_paletteSwapArmWidth');
    this.#waveNoiseMapUniform = this.#requireUniform('u_waveNoiseMapEnabled');
    this.#waveWarpXUniform = this.#requireUniform('u_waveWarpX');
    this.#waveWarpYUniform = this.#requireUniform('u_waveWarpY');
    this.#waveOffAxisYUniform = this.#requireUniform('u_waveOffAxisY');
    this.#waveOffAxisXUniform = this.#requireUniform('u_waveOffAxisX');
    this.#waveWarpXMultUniform = this.#requireUniform('u_waveWarpXMult');
    this.#waveWarpYMultUniform = this.#requireUniform('u_waveWarpYMult');
    this.#waveWarpDivisorUniform = this.#requireUniform('u_waveWarpDivisor');
    this.#singlePaletteUniform = this.#getOptionalUniform('u_singlePaletteMode');
    this.#desaturateUniform = this.#requireUniform('u_desaturate');
    this.#randomValuesUniform = this.#requireUniform('u_randomValues[0]');
    this.#uvSpiralMapUniform = this.#requireUniform('u_uvSpiralMap[0]');
    this.#polyDetailDataUniform = this.#requireUniform('u_polyDetailData[0]');
    this.#marginUniform = this.#requireUniform('u_margin');

    if (this.#positionLocation < 0) {
      gl.deleteBuffer(this.#buffer);
      gl.deleteProgram(this.#program);
      throw new Error('Failed to locate Trichro shader attributes');
    }

    gl.useProgram(this.#program);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.#buffer);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  }

  #requireUniform(name: string): WebGLUniformLocation {
    const uniform = this.gl.getUniformLocation(this.#program, name);
    if (uniform === null) {
      throw new Error(`Failed to locate Trichro uniform: ${name}`);
    }
    return uniform;
  }

  #getOptionalUniform(name: string): WebGLUniformLocation | null {
    return this.gl.getUniformLocation(this.#program, name);
  }

  #applySharedUniforms(data: TrichroRenderData, params: Readonly<TrichroParams>): void {
    const gl = this.gl;
    gl.uniform2f(this.#resolutionUniform, this.canvas.width, this.canvas.height);
    gl.uniform4f(
      this.#backgroundUniform,
      data.backgroundColor[0],
      data.backgroundColor[1],
      data.backgroundColor[2],
      data.backgroundColor[3],
    );
    gl.uniform4f(
      this.#highlightUniform,
      data.highlightColor[0],
      data.highlightColor[1],
      data.highlightColor[2],
      data.highlightColor[3],
    );
    gl.uniform4f(
      this.#lineColorUniform,
      data.lineColor[0],
      data.lineColor[1],
      data.lineColor[2],
      data.lineColor[3],
    );
    if (this.#strokeColorUniform) {
      gl.uniform4f(
        this.#strokeColorUniform,
        data.strokeColor[0],
        data.strokeColor[1],
        data.strokeColor[2],
        data.strokeColor[3],
      );
    }
    gl.uniform1i(this.#drawOutlinesUniform, 0); // overridden per-layer in #drawLayer
    gl.uniform1i(this.#strokeBorderUniform, params.line.strokeBorder ? 1 : 0);
    gl.uniform1i(this.#drawGridUniform, params.overlay.drawGrid ? 1 : 0);
    gl.uniform1f(
      this.#seedUniform,
      params.structure.seed + params.palette.seed * 0.17 + params.line.seed * 0.031,
    );
    gl.uniform1f(this.#shadingUniform, params.line.shadingStrength);
    gl.uniform1f(this.#lineContrastUniform, params.line.lineContrast);
    gl.uniform1f(this.#lineThicknessUniform, params.line.lineThickness);
    gl.uniform1f(this.#gridWidthUniform, data.gridWidth);
    gl.uniform1f(this.#gridMarginXUniform, data.gridMarginX);
    gl.uniform1f(this.#gridMarginYUniform, data.gridMarginY);
    gl.uniform1f(this.#gridLineWeightUniform, params.overlay.gridLineWeight);
    gl.uniform1f(this.#gridDivisionsUniform, params.overlay.drawGridDivisions);
    gl.uniform1f(this.#gridBleedThroughUniform, 0.0); // overridden per-layer in #drawLayer
    gl.uniform1i(this.#enableWarpUniform, params.displacement.enableWarpLayer ? 1 : 0);
    gl.uniform1f(this.#uvWarpScaleUniform, params.displacement.uvWarpScale);
    gl.uniform1f(this.#uvWarpStrengthUniform, params.displacement.uvWarpStrength);
    gl.uniform1i(this.#enableSpiralUniform, params.displacement.enableUvSpiralize ? 1 : 0);
    gl.uniform1f(this.#spiralScaleUniform, params.displacement.uvSpiralizeScale);
    gl.uniform1f(this.#spiralStrengthUniform, params.displacement.uvSpiralizeStrength);
    gl.uniform1i(this.#enablePaletteSwapUniform, params.overlay.enablePaletteSwapWarp ? 1 : 0);
    gl.uniform1f(this.#paletteSwapScaleUniform, params.overlay.paletteSwapWarpScale);
    gl.uniform1f(this.#paletteSwapNoiseUniform, params.overlay.paletteSwapNoiseOffset);
    gl.uniform1f(this.#paletteSwapArmUniform, params.overlay.paletteSwapArmWidth);
    gl.uniform1i(this.#waveNoiseMapUniform, params.displacement.enableWaveNoiseMap ? 1 : 0);
    gl.uniform1i(this.#waveWarpXUniform, params.displacement.enableWaveWarpX ? 1 : 0);
    gl.uniform1i(this.#waveWarpYUniform, params.displacement.enableWaveWarpY ? 1 : 0);
    gl.uniform1i(this.#waveOffAxisYUniform, params.displacement.enableWaveOffAxisY ? 1 : 0);
    gl.uniform1i(this.#waveOffAxisXUniform, params.displacement.enableWaveOffAxisX ? 1 : 0);
    gl.uniform1f(this.#waveWarpXMultUniform, params.displacement.waveWarpXMultiplier);
    gl.uniform1f(this.#waveWarpYMultUniform, params.displacement.waveWarpYMultiplier);
    gl.uniform1f(this.#waveWarpDivisorUniform, params.displacement.waveWarpDivisor);
    if (this.#singlePaletteUniform) {
      gl.uniform1i(this.#singlePaletteUniform, params.palette.singlePaletteMode ? 1 : 0);
    }
    gl.uniform1i(this.#desaturateUniform, params.palette.paletteMode === 'bw' ? 1 : 0);
    gl.uniform1fv(this.#randomValuesUniform, data.randomValues);
    gl.uniform1fv(this.#uvSpiralMapUniform, data.uvSpiralMap);
    gl.uniform1f(this.#marginUniform, data.frameMargin);
  }

  #drawLayer(
    layer: TrichroRenderLayer,
    params: Readonly<TrichroParams>,
    data: TrichroRenderData,
  ): void {
    const gl = this.gl;
    gl.useProgram(this.#program);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.#buffer);
    gl.bufferData(gl.ARRAY_BUFFER, layer.quadVertices, gl.STATIC_DRAW);
    this.#applySharedUniforms(data, params);
    gl.uniform1i(this.#numPolygonsUniform, layer.polygonCount);
    gl.uniform2fv(this.#polyVerticesUniform, layer.polygonVertices);
    gl.uniform2iv(this.#polyIndexDataUniform, layer.polygonIndexData);
    gl.uniform3fv(this.#polyColorsUniform, layer.polygonColors);
    gl.uniform3fv(this.#polyAltColorsUniform, layer.polygonAltColors);
    gl.uniform1i(this.#isBackgroundUniform, layer.isBackground ? 1 : 0);
    gl.uniform1i(
      this.#drawOutlinesUniform,
      layer.drawOutlines && params.line.lineThickness > 0 ? 1 : 0,
    );
    gl.uniform1f(this.#gridBleedThroughUniform, layer.gridBleedThrough ? 1.0 : 0.0);
    gl.uniform1iv(this.#polyDetailDataUniform, layer.polygonDetailData);

    gl.enableVertexAttribArray(this.#positionLocation);
    gl.vertexAttribPointer(this.#positionLocation, 2, gl.FLOAT, false, 8, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT);
  }

  render(data: TrichroRenderData, params: Readonly<TrichroParams>): void {
    const gl = this.gl;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(
      data.backgroundColor[0],
      data.backgroundColor[1],
      data.backgroundColor[2],
      data.backgroundColor[3],
    );
    gl.clear(gl.COLOR_BUFFER_BIT);

    for (const layer of data.layers) {
      this.#drawLayer(layer, params, data);
    }
  }

  destroy(): void {
    this.gl.deleteBuffer(this.#buffer);
    this.gl.deleteProgram(this.#program);
  }
}
