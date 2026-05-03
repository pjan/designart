import type { Hsl01 } from '$lib/color';
import type { AABB, Vec2 } from '$lib/geometry';
import { createRandomRoot } from '$lib/random';
import { createScalarField, type ScalarField } from '$lib/scalarfield';
import {
  MATERIAL_CATALOG,
  applyDirectionalLightnessOffset,
  applyHslMaterialJitter,
  applyMaterialPreset,
  applyMaterialTransform,
  blendRgbaBuffers,
  brushStreaksInAABB,
  colorToRgba01,
  constantMask,
  createMaterialNoiseCache,
  createRasterMaterialMask,
  createRgbaBuffer,
  linearMask,
  materialPreset,
  microdotMarks,
  noiseMask,
  normalizedNoiseAt,
  particleTrailMarks,
  pigmentDotsAlongSegment,
  radialMask,
  rasterizeMaterialMask,
  ringTextureMarks,
  scratchMarks,
  sparkleMarks,
  speckleMarks,
  tangentDirectionLabel,
  type MaterialCatalogEntry,
  type MaterialMark,
  type MaterialMask,
  type MaterialRuntime,
  type MaterialTransformConfig,
  type RasterMaterialMask,
  type RgbaBuffer,
} from '$lib/materials';
import type { ModuleLabMaterialMode, ModuleLabParams } from '../params.ts';

export interface MaterialsAssignmentSample {
  readonly point: Vec2;
  readonly label: string;
  readonly color: Hsl01;
  readonly normalizedNoise: number;
}

export interface MaterialsSceneData {
  readonly bounds: AABB;
  readonly base: RgbaBuffer;
  readonly output: RgbaBuffer;
  readonly mask: RasterMaterialMask;
  readonly marks: readonly MaterialMark[];
  readonly assignmentSamples: readonly MaterialsAssignmentSample[];
  readonly catalog: readonly MaterialCatalogEntry[];
  readonly stats: readonly string[];
}

export function buildMaterialsScene(params: Readonly<ModuleLabParams>): MaterialsSceneData {
  const bounds = { minX: 0, minY: 0, maxX: params.canvasWidth, maxY: params.canvasHeight };
  const root = createRandomRoot(params.seed, { algorithm: 'module-lab.materials' });
  const field = createPaperField(params);
  const runtime: MaterialRuntime = { rng: root.stream('materials'), scalar: field };
  const base = makeBaseBuffer(params, field);
  const mask = rasterizeMaterialMask(maskForParams(params, bounds, field), {
    width: Math.max(2, Math.floor(params.canvasWidth)),
    height: Math.max(2, Math.floor(params.canvasHeight)),
    bounds,
  });
  const marks = marksForParams(params, bounds, field, runtime);
  const output = outputForParams(params, base, mask, runtime);
  const assignmentSamples = assignmentForParams(params, bounds, field, runtime);
  const stats = statsForScene(params, base, output, mask, marks, assignmentSamples);

  return { bounds, base, output, mask, marks, assignmentSamples, catalog: MATERIAL_CATALOG, stats };
}

function makeBaseBuffer(params: Readonly<ModuleLabParams>, field: ScalarField): RgbaBuffer {
  const buffer = createRgbaBuffer(params.canvasWidth, params.canvasHeight, [0.96, 0.92, 0.82, 1]);
  const cx = params.canvasWidth * 0.52;
  const cy = params.canvasHeight * 0.48;
  const maxD = Math.hypot(params.canvasWidth, params.canvasHeight) * 0.58;
  for (let y = 0; y < buffer.height; y++) {
    for (let x = 0; x < buffer.width; x++) {
      const i = (y * buffer.width + x) * 4;
      const n = field.sample(x, y);
      const radial = 1 - Math.min(1, Math.hypot(x - cx, y - cy) / maxD);
      buffer.data[i] = Math.round(210 + radial * 32 + n * 16);
      buffer.data[i + 1] = Math.round(197 + radial * 26 + n * 12);
      buffer.data[i + 2] = Math.round(166 + radial * 20 + n * 8);
      buffer.data[i + 3] = 255;
    }
  }
  return buffer;
}

function createPaperField(params: Readonly<ModuleLabParams>): ScalarField {
  return createScalarField({
    type: 'noise',
    noiseType: 'perlin',
    seed: params.seed,
    frequency: 0.008 * Math.max(0.15, params.materials.scale),
    amplitude: 1,
  });
}

function maskForParams(params: Readonly<ModuleLabParams>, bounds: AABB, field: ScalarField): MaterialMask {
  const center = { x: (bounds.minX + bounds.maxX) * 0.5, y: (bounds.minY + bounds.maxY) * 0.5 };
  switch (params.materials.maskType) {
    case 'constant':
      return constantMask(params.materials.opacity);
    case 'linear':
      return linearMask({
        from: { x: bounds.minX, y: bounds.maxY },
        to: { x: bounds.maxX, y: bounds.minY },
        curve: 'smootherstep',
      });
    case 'noise':
      return noiseMask(field, { min: 0.1, max: 0.9, curve: 'smoothstep' });
    case 'raster': {
      const width = 48;
      const height = 48;
      const values = new Float32Array(width * height);
      for (let row = 0; row < height; row++) {
        for (let col = 0; col < width; col++) {
          const u = col / Math.max(1, width - 1);
          const v = row / Math.max(1, height - 1);
          values[row * width + col] = Math.max(0, Math.min(1, 1 - Math.hypot(u - 0.5, v - 0.5) * 1.75));
        }
      }
      return createRasterMaterialMask(values, width, height, bounds);
    }
    case 'radial':
    default:
      return radialMask({
        center,
        radius: Math.min(bounds.maxX - bounds.minX, bounds.maxY - bounds.minY) * 0.46,
        innerRadius: Math.min(bounds.maxX - bounds.minX, bounds.maxY - bounds.minY) * 0.08,
        curve: 'smootherstep',
      });
  }
}

function outputForParams(
  params: Readonly<ModuleLabParams>,
  base: RgbaBuffer,
  mask: RasterMaterialMask,
  runtime: MaterialRuntime,
): RgbaBuffer {
  const { materials } = params;
  if (materials.mode === 'buffer') {
    const layer = createRgbaBuffer(base.width, base.height, colorToRgba01('#0a9396', [0, 0.5, 0.5, 1]));
    return blendRgbaBuffers(base, layer, { opacity: materials.opacity, blendMode: materials.blendMode });
  }
  if (materials.mode === 'preset') {
    return applyMaterialPreset(base, materialPreset(materials.preset, materials.strength), runtime);
  }
  if (materials.mode === 'masks') {
    return applyMaterialTransform(base, {
      kind: 'colorRamp',
      options: {
        channel: 'luminance',
        stops: [
          { t: 0, color: '#081c15' },
          { t: 0.5, color: '#0a9396' },
          { t: 1, color: '#f6f0dd' },
        ],
      },
    }, runtime);
  }
  if (materials.mode === 'marks' || materials.mode === 'assignment') {
    return applyMaterialTransform(base, {
      kind: 'grain',
      options: { amount: materials.amount * 0.35, monochrome: true },
    }, runtime);
  }
  return applyMaterialTransform(base, transformForMode(params, materials.mode, mask), runtime);
}

function transformForMode(
  params: Readonly<ModuleLabParams>,
  mode: Exclude<ModuleLabMaterialMode, 'preset' | 'masks' | 'marks' | 'assignment' | 'buffer'>,
  mask: RasterMaterialMask,
): MaterialTransformConfig {
  const { materials } = params;
  const amount = materials.amount;
  const strength = materials.strength;
  switch (mode) {
    case 'grain':
      return { kind: mode, options: { amount, monochrome: true, luminanceBias: 0.25 } };
    case 'filmGrain':
      return { kind: mode, options: { amount, monochrome: false, blockSize: Math.max(1, Math.round(materials.spacing / 7)), clusterAmount: materials.jitter } };
    case 'luminanceSpeckle':
      return { kind: mode, options: { amount, darkProbability: 0.001 + strength * 0.01, lightProbability: 0.001 + strength * 0.006 } };
    case 'mezzotint':
      return { kind: mode, options: { amount, darkProbability: 0.08 + strength * 0.14, lightProbability: 0.03 + strength * 0.08 } };
    case 'textureOverlay':
      return {
        kind: mode,
        options: {
          texture: makeTextureBuffer(params),
          opacity: materials.opacity,
          blendMode: materials.blendMode,
          scale: Math.max(0.2, materials.scale),
          wrap: 'repeat',
        },
      };
    case 'colorRamp':
      return {
        kind: mode,
        options: {
          stops: [
            { t: 0, color: '#071833' },
            { t: 0.42, color: '#175f9a' },
            { t: 0.72, color: '#d48158' },
            { t: 1, color: '#f6f0dd' },
          ],
        },
      };
    case 'canvasWeave':
      return { kind: mode, options: { spacingX: Math.max(2, materials.spacing), spacingY: Math.max(2, materials.spacing * 0.8), strength: amount, jitter: materials.jitter } };
    case 'vignette':
      return { kind: mode, options: { strength, power: 1 + materials.scale * 2, color: '#0b1411' } };
    case 'emboss':
      return { kind: mode, options: { strength: Math.max(0.1, amount * 0.08), lightAngle: materials.angle, lightElevation: 0.65, mask } };
    case 'bokashiGradient':
      return { kind: mode, options: { direction: Math.cos(materials.angle) >= 0 ? 'horizontal' : 'vertical', mask, strength, radius: Math.max(1, Math.round(materials.radius)) } };
    case 'scanlines':
      return { kind: mode, options: { spacing: Math.max(2, Math.round(materials.spacing)), darken: amount, wobble: materials.jitter * 12 } };
    case 'registrationOffset':
      return { kind: mode, options: { red: { x: amount * 0.08, y: 0 }, green: { x: 0, y: -amount * 0.04 }, blue: { x: -amount * 0.08, y: amount * 0.06 } } };
    case 'halftone':
      return { kind: mode, options: { cellSize: Math.max(3, Math.round(materials.spacing)), angle: materials.angle, blend: strength } };
    case 'dither':
      return { kind: mode, options: { kind: materials.dither, threshold: 0.5 } };
    case 'glaze':
      return { kind: mode, options: { color: '#0a9396', opacity: materials.opacity, blendMode: materials.blendMode } };
    case 'neighborWash':
      return { kind: mode, options: { passes: Math.max(1, Math.round(materials.scale * 3)), mix: Math.min(0.95, strength), radius: Math.max(1, Math.round(materials.radius / 12)) } };
  }
}

function makeTextureBuffer(params: Readonly<ModuleLabParams>): RgbaBuffer {
  const size = 128;
  const field = createScalarField({
    type: 'noise',
    noiseType: 'value',
    seed: params.seed + 17,
    frequency: 0.035,
    amplitude: 1,
  });
  const texture = createRgbaBuffer(size, size, [0.5, 0.5, 0.5, 1]);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const n = Math.round(70 + field.sample(x, y) * 170);
      texture.data[i] = n;
      texture.data[i + 1] = Math.max(0, n - 8);
      texture.data[i + 2] = Math.max(0, n - 18);
      texture.data[i + 3] = 255;
    }
  }
  return texture;
}

function marksForParams(
  params: Readonly<ModuleLabParams>,
  bounds: AABB,
  field: ScalarField,
  runtime: MaterialRuntime,
): readonly MaterialMark[] {
  const materialBounds = { minX: bounds.minX, minY: bounds.minY, maxX: bounds.maxX, maxY: bounds.maxY };
  const dry = params.materials.drybrush
    ? { paperHeightField: field, drybrushThreshold: 0.44, drybrushSoftness: 0.24 }
    : {};
  const count = Math.max(1, Math.round(params.materials.count));
  const color = '#f6f0dd';
  switch (params.materials.markType) {
    case 'microdot':
      return microdotMarks({ bounds: materialBounds, count, radius: [0.5, Math.max(0.6, params.materials.radius * 0.08)], opacity: [0.12, params.materials.opacity], color, blendMode: params.materials.blendMode, ...dry }, runtime);
    case 'sparkle':
      return sparkleMarks({ bounds: materialBounds, count: Math.max(1, Math.round(count / 4)), radius: [1, Math.max(1.5, params.materials.radius * 0.12)], opacity: [0.12, params.materials.opacity], clusterSize: [1, 4], color, ...dry }, runtime);
    case 'scratch':
      return scratchMarks({ bounds: materialBounds, count: Math.max(1, Math.round(count / 3)), length: [params.materials.radius, params.materials.radius * 4], width: [0.4, 1.8], angle: params.materials.angle, angleJitter: params.materials.jitter, opacity: [0.08, params.materials.opacity], color, ...dry }, runtime);
    case 'streak':
      return brushStreaksInAABB({ bounds: materialBounds, count: Math.max(1, Math.round(count / 3)), width: [1, Math.max(2, params.materials.radius * 0.25)], length: [params.materials.radius, params.materials.radius * 5], orientation: Math.abs(Math.cos(params.materials.angle)) > 0.5 ? 'horizontal' : 'vertical', color, ...dry }, runtime);
    case 'ring':
      return ringTextureMarks({ bounds: materialBounds, count: Math.max(1, Math.round(count / 5)), rx: [params.materials.radius * 0.35, params.materials.radius], ry: [params.materials.radius * 0.2, params.materials.radius * 0.8], strokeWidth: [0.8, 2.4], opacity: [0.08, params.materials.opacity], color, ...dry }, runtime);
    case 'particleTrail': {
      const starts = speckleMarks({ bounds: materialBounds, count: Math.max(1, Math.round(count / 28)), radius: [1, 1], opacity: [1, 1], ...dry }, runtime).map((dot) => dot.center);
      return particleTrailMarks({ starts, direction: params.materials.angle, length: [params.materials.radius, params.materials.radius * 5], steps: [4, 12], radius: [0.7, 2.2], opacity: [params.materials.opacity, 0.04], color, ...dry }, runtime);
    }
    case 'pigment':
      return pigmentDotsAlongSegment({ a: { x: bounds.minX, y: bounds.maxY * 0.58 }, b: { x: bounds.maxX, y: bounds.minY + bounds.maxY * 0.34 }, count, offset: [0, params.materials.radius * 2], radius: [1, Math.max(2, params.materials.radius * 0.16)], opacity: [0.05, params.materials.opacity], color, ...dry }, runtime);
    case 'speckle':
    default:
      return speckleMarks({ bounds: materialBounds, count, radius: [0.6, Math.max(1, params.materials.radius * 0.14)], opacity: [0.05, params.materials.opacity], color, ...dry }, runtime);
  }
}

function assignmentForParams(
  params: Readonly<ModuleLabParams>,
  bounds: AABB,
  field: ScalarField,
  runtime: MaterialRuntime,
): readonly MaterialsAssignmentSample[] {
  const cache = createMaterialNoiseCache();
  const labels = ['right', 'downRight', 'down', 'downLeft', 'left', 'upLeft', 'up', 'upRight'] as const;
  const base: Hsl01 = [0.46, 0.42, 0.52];
  const samples: MaterialsAssignmentSample[] = [];
  const cols = 7;
  const rows = 5;
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const point = {
        x: bounds.minX + ((col + 1) / (cols + 1)) * (bounds.maxX - bounds.minX),
        y: bounds.minY + ((row + 1) / (rows + 1)) * (bounds.maxY - bounds.minY),
      };
      const tangent = { x: Math.cos(params.materials.angle + col * 0.55), y: Math.sin(params.materials.angle + row * 0.45) };
      const label = tangentDirectionLabel(tangent, labels);
      const shifted = applyDirectionalLightnessOffset(base, label, {
        labels: {
          right: 0.08,
          downRight: 0.04,
          down: -0.04,
          downLeft: -0.08,
          left: -0.1,
          upLeft: -0.04,
          up: 0.04,
          upRight: 0.08,
        },
      });
      const color = applyHslMaterialJitter(shifted, {
        hue: 0.015 * params.materials.jitter,
        saturation: 0.08 * params.materials.jitter,
        lightness: 0.06 * params.materials.jitter,
      }, runtime);
      samples.push({
        point,
        label,
        color,
        normalizedNoise: normalizedNoiseAt({ field, x: point.x, y: point.y, scale: Math.max(1, params.materials.spacing), cache, bounds }),
      });
    }
  }
  return samples;
}

function statsForScene(
  params: Readonly<ModuleLabParams>,
  base: RgbaBuffer,
  output: RgbaBuffer,
  mask: RasterMaterialMask,
  marks: readonly MaterialMark[],
  assignmentSamples: readonly MaterialsAssignmentSample[],
): readonly string[] {
  return [
    `materials: ${params.materials.mode}`,
    params.materials.mode === 'preset' ? `preset: ${params.materials.preset}` : `mask/mark: ${params.materials.maskType} / ${params.materials.markType}`,
    `buffer: ${base.width}x${base.height}`,
    `transform delta: ${averageDelta(base, output).toFixed(1)}`,
    `mask mean: ${meanMask(mask).toFixed(2)}`,
    `marks: ${marks.length}`,
    `assignment samples: ${assignmentSamples.length}`,
    params.materials.showCatalog ? `catalog entries: ${MATERIAL_CATALOG.length}` : `dither/blend: ${params.materials.dither} / ${params.materials.blendMode}`,
  ];
}

function averageDelta(a: RgbaBuffer, b: RgbaBuffer): number {
  let delta = 0;
  for (let i = 0; i < a.data.length; i += 4) {
    delta += Math.abs((a.data[i] ?? 0) - (b.data[i] ?? 0));
    delta += Math.abs((a.data[i + 1] ?? 0) - (b.data[i + 1] ?? 0));
    delta += Math.abs((a.data[i + 2] ?? 0) - (b.data[i + 2] ?? 0));
  }
  return delta / Math.max(1, (a.data.length / 4) * 3);
}

function meanMask(mask: RasterMaterialMask): number {
  let total = 0;
  for (const value of mask.values) total += value;
  return total / Math.max(1, mask.values.length);
}
