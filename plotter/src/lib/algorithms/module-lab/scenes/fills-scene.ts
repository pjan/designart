import type {
  AABB,
  Circle,
  Polygon,
  Rect,
  Vec2,
} from '$lib/geometry';
import { pointInPolygon } from '$lib/geometry';
import {
  fillMarkResult,
  type FillLayerRecipe,
  type FillRegion,
  type FillResult,
  generateFill,
} from '$lib/fills';
import {
  brushStreaksInAABB,
  microdotMarks,
  particleTrailMarks,
  ringTextureMarks,
  scratchMarks,
  sparkleMarks,
  speckleMarks,
  type MaterialMark,
  type MaterialRuntime,
} from '$lib/materials';
import { createRandomRoot, type RandomStream } from '$lib/random';
import {
  createScalarField,
  rasterizeScalarField,
  sampleDerivatives,
  type RasterScalarFieldData,
  type ScalarField,
} from '$lib/scalarfield';
import type { ModuleLabParams } from '../params.ts';

export interface FillsVectorSample {
  readonly point: Vec2;
  readonly angle: number;
  readonly speed: number;
}

export interface FillsSceneData {
  readonly bounds: AABB;
  readonly region: FillRegion;
  readonly regionOutline: readonly Vec2[];
  readonly densityRaster: RasterScalarFieldData;
  readonly vectorSamples: readonly FillsVectorSample[];
  readonly result: FillResult;
  readonly layers: readonly FillLayerRecipe[];
  readonly stats: readonly string[];
}

export function buildFillsScene(params: Readonly<ModuleLabParams>): FillsSceneData {
  const bounds = fillBounds(params);
  const root = createRandomRoot(params.seed, { algorithm: 'module-lab.fills' });
  const densityField = createFillDensityField(params, root.seedFor('density'));
  const vectorField = createFillVectorField(params, root.seedFor('vector'));
  const region = fillRegionForParams(params, bounds, densityField);
  const regionOutline = outlineForRegion(region);
  const densityRaster = rasterizeScalarField(densityField, aabbToRect(bounds), 96, 96);
  const runtime = { rng: root.stream('fills'), scalar: densityField };
  const result = resultForParams(params, bounds, region, densityField, vectorField, runtime);
  const layers = layerRecipesForParams(params, region, densityField, vectorField);
  const vectorSamples = vectorSamplesForParams(params, bounds, vectorField);
  const stats = statsForScene(params, result, layers);

  return { bounds, region, regionOutline, densityRaster, vectorSamples, result, layers, stats };
}

function fillBounds(params: Readonly<ModuleLabParams>): AABB {
  const margin = Math.max(46, Math.min(params.canvasWidth, params.canvasHeight) * 0.09);
  return {
    minX: margin,
    minY: margin,
    maxX: params.canvasWidth - margin,
    maxY: params.canvasHeight - margin,
  };
}

function createFillDensityField(params: Readonly<ModuleLabParams>, seed: number): ScalarField {
  const base = createScalarField({
    type: 'composite',
    op: 'multiply',
    sources: [
      {
        type: 'noise',
        noiseType: 'perlin',
        seed,
        frequency: 0.006,
        amplitude: 1,
      },
      {
        type: 'radialGradient',
        center: { x: params.canvasWidth * 0.58, y: params.canvasHeight * 0.48 },
        radius: Math.min(params.canvasWidth, params.canvasHeight) * 0.56,
        innerValue: 1,
        outerValue: 0.12,
        falloff: 'smootherstep',
      },
    ],
  });

  return {
    metadata: {
      kind: 'transform',
      rangeKind: 'unit',
      range: { min: 0, max: 1 },
      seed,
      label: 'module-lab.fills.density',
    },
    sample(x, y, z) {
      const raw = base.sample(x, y, z);
      const t = clamp01((raw - params.fills.densityMin) / Math.max(1e-9, params.fills.densityMax - params.fills.densityMin));
      return params.fills.invertDensity ? 1 - t : t;
    },
  };
}

function createFillVectorField(params: Readonly<ModuleLabParams>, seed: number): ScalarField {
  return createScalarField({
    type: 'noise',
    noiseType: 'perlin',
    seed,
    frequency: 0.0045 + params.fills.spacingGradient * 0.003,
    amplitude: 1,
  });
}

function fillRegionForParams(
  params: Readonly<ModuleLabParams>,
  bounds: AABB,
  field: ScalarField,
): FillRegion {
  const inset = Math.max(0, params.fills.inset);
  const inner = insetAABB(bounds, inset);
  const rect = aabbToRect(inner);
  switch (params.fills.regionKind) {
    case 'rect':
      return { kind: 'rect', rect };
    case 'aabb':
      return { kind: 'aabb', bounds: inner };
    case 'circle': {
      const width = inner.maxX - inner.minX;
      const height = inner.maxY - inner.minY;
      const circle: Circle = {
        type: 'circle',
        center: { x: (inner.minX + inner.maxX) * 0.5, y: (inner.minY + inner.maxY) * 0.5 },
        radius: Math.min(width, height) * 0.43,
      };
      return { kind: 'circle', circle };
    }
    case 'scalarMask':
      return { kind: 'scalarMask', bounds: inner, field, threshold: 0.38 };
    case 'polygon':
    default: {
      const polygon: Polygon = {
        type: 'polygon',
        points: [
          { x: inner.minX + (inner.maxX - inner.minX) * 0.5, y: inner.minY + (inner.maxY - inner.minY) * 0.05 },
          { x: inner.minX + (inner.maxX - inner.minX) * 0.9, y: inner.minY + (inner.maxY - inner.minY) * 0.3 },
          { x: inner.minX + (inner.maxX - inner.minX) * 0.75, y: inner.minY + (inner.maxY - inner.minY) * 0.88 },
          { x: inner.minX + (inner.maxX - inner.minX) * 0.2, y: inner.minY + (inner.maxY - inner.minY) * 0.75 },
          { x: inner.minX + (inner.maxX - inner.minX) * 0.1, y: inner.minY + (inner.maxY - inner.minY) * 0.25 },
        ],
      };
      return { kind: 'polygon', polygon };
    }
  }
}

function resultForParams(
  params: Readonly<ModuleLabParams>,
  bounds: AABB,
  region: FillRegion,
  densityField: ScalarField,
  vectorField: ScalarField,
  runtime: MaterialRuntime,
): FillResult {
  if (params.fills.patternKind === 'materialMarks') {
    return fillMarkResult(materialMarks(params, bounds, region, runtime));
  }
  const [layer] = layerRecipesForParams(params, region, densityField, vectorField);
  if (!layer) return { lines: [], points: [], marks: [], tiles: [], stats: { generated: 0, accepted: 0, rejected: 0, clipped: 0, fragments: 0 } };
  return generateFill(layer.pattern, { rng: runtime.rng.fork(`public-${params.fills.patternKind}`) });
}

function materialMarks(
  params: Readonly<ModuleLabParams>,
  bounds: AABB,
  region: FillRegion,
  runtime: MaterialRuntime,
): readonly MaterialMark[] {
  const count = Math.max(1, Math.floor(params.fills.count));
  const materialBounds = bounds;
  const range = [params.fills.radiusMin, params.fills.radiusMax] as const;
  const opacity = [params.fills.opacityMin, params.fills.opacityMax] as const;
  const marks = params.fills.markKind === 'microdot'
    ? microdotMarks({ bounds: materialBounds, count, radius: range, opacity, color: '#f6f0dd' }, runtime)
    : params.fills.markKind === 'sparkle'
      ? sparkleMarks({ bounds: materialBounds, count: Math.ceil(count / 3), radius: range, opacity, color: '#f6f0dd' }, runtime)
      : params.fills.markKind === 'scratch'
        ? scratchMarks({ bounds: materialBounds, count: Math.ceil(count / 3), length: [params.fills.minLength, params.fills.maxLength], width: [0.6, 2.4], angle: params.fills.angle, angleJitter: params.fills.angleJitter, opacity, color: '#f6f0dd' }, runtime)
        : params.fills.markKind === 'streak'
          ? brushStreaksInAABB({ bounds: materialBounds, count: Math.ceil(count / 4), width: [1, 4], length: [params.fills.minLength, params.fills.maxLength], orientation: 'mixed', color: '#f6f0dd' }, runtime)
          : params.fills.markKind === 'ring'
            ? ringTextureMarks({ bounds: materialBounds, count: Math.ceil(count / 5), rx: range, ry: [params.fills.radiusMin * 0.75, params.fills.radiusMax * 1.35], strokeWidth: [0.6, 2.6], opacity, color: '#f6f0dd' }, runtime)
            : params.fills.markKind === 'particleTrail'
              ? particleTrailMarks({ starts: randomRegionPoints(bounds, region, runtime.rng.fork('trail'), Math.ceil(count / 16)), direction: params.fills.angle, length: [params.fills.minLength, params.fills.maxLength], steps: [4, 12], radius: range, opacity, color: '#f6f0dd' }, runtime)
              : speckleMarks({ bounds: materialBounds, count, radius: range, opacity, color: '#f6f0dd' }, runtime);
  return marks.filter((mark) => markInRegion(region, mark));
}

function randomRegionPoints(bounds: AABB, region: FillRegion, rng: RandomStream, count: number): readonly Vec2[] {
  const rect = aabbToRect(bounds);
  const points: Vec2[] = [];
  const maxAttempts = Math.max(count * 20, count);
  for (let i = 0; i < maxAttempts && points.length < count; i++) {
    const point = {
      x: rng.float(rect.x, rect.x + rect.width),
      y: rng.float(rect.y, rect.y + rect.height),
    };
    if (contains(region, point)) points.push(point);
  }
  return points;
}

function layerRecipesForParams(
  params: Readonly<ModuleLabParams>,
  region: FillRegion,
  densityField: ScalarField,
  vectorField: ScalarField,
): readonly FillLayerRecipe[] {
  const density = params.fills.densityMode === 'constant'
    ? { type: 'constant' as const, value: params.fills.densityValue }
    : { type: 'scalarField' as const, field: densityField, min: params.fills.densityMin, max: params.fills.densityMax, invert: params.fills.invertDensity };
  const clipping = {
    minSegmentLength: params.fills.minSegmentLength,
    minSegmentLengthFraction: params.fills.minSegmentLengthFraction,
    shortenBy: params.fills.shortenBy,
    includeBoundary: params.fills.includeBoundary,
  };
  const jitter = {
    positionJitter: params.fills.positionJitter,
    angleJitter: params.fills.angleJitter,
    lengthJitter: params.fills.lengthJitter,
    dropout: params.fills.dropout,
  };
  const bounds = { region, inset: params.fills.inset };
  const base = { ...bounds, ...clipping, ...jitter };
  const orientation = params.fills.orientationMode === 'scalarGradient'
    ? { type: 'scalarGradient' as const, field: densityField, rotate: params.fills.angle, epsilon: Math.max(1, params.fills.cellSize * 0.25) }
    : params.fills.orientationMode === 'vectorField'
      ? { type: 'vectorField' as const, sampler: { sample: (x: number, y: number) => ({ angle: vectorAngle(vectorField, x, y), speed: 1 }) }, rotate: params.fills.angle }
      : { type: 'angle' as const, angle: params.fills.angle };

  const options = params.fills.patternKind === 'crossHatch'
    ? { ...base, density, passes: [{ angle: params.fills.angle, spacing: params.fills.spacing, phase: params.fills.phase, continuous: params.fills.continuous, hatchScope: params.fills.hatchScope, spacingGradient: params.fills.spacingGradient, role: 'primary' }, { angle: params.fills.angle + Math.PI / 2, spacing: params.fills.spacing * 1.12, phase: params.fills.phase, continuous: params.fills.continuous, hatchScope: params.fills.hatchScope, spacingGradient: params.fills.spacingGradient, role: 'secondary' }] }
    : params.fills.patternKind === 'stipple'
      ? { ...bounds, method: params.fills.stippleMethod, count: params.fills.count, density, radius: [params.fills.radiusMin, params.fills.radiusMax] as const, minSpacing: params.fills.stippleMethod === 'poisson' ? params.fills.spacing : params.fills.minSpacing, maxSpacing: params.fills.maxSpacing, maxAttempts: params.fills.maxItems }
      : params.fills.patternKind === 'stripe'
        ? { ...base, angle: params.fills.angle, stripeWidth: params.fills.stripeWidth, gapWidth: params.fills.gapWidth, phase: params.fills.phase, roleStrategy: params.fills.roleStrategy }
        : params.fills.patternKind === 'tile'
          ? { ...bounds, ...jitter, lattice: params.fills.tileLattice, spacing: params.fills.spacing, density, orientation, scale: [params.fills.radiusMin, params.fills.radiusMax] as const, maxTiles: params.fills.maxItems }
          : params.fills.patternKind === 'contour'
            ? { ...bounds, ...clipping, field: densityField, levels: Array.from({ length: Math.max(1, Math.floor(params.fills.contourLevels)) }, (_, i) => (i + 1) / (Math.floor(params.fills.contourLevels) + 1)), cellSize: params.fills.cellSize, spacing: params.fills.spacing }
            : params.fills.patternKind === 'flowHatch'
              ? { ...bounds, ...clipping, sampler: { sample: (x: number, y: number) => ({ angle: vectorAngle(vectorField, x, y), speed: 1 }) }, seedMethod: 'random' as const, count: params.fills.count, stepSize: params.fills.stepSize, maxLength: params.fills.maxLength, minLength: params.fills.minLength, density }
              : params.fills.patternKind === 'materialMarks'
                ? { ...bounds, kind: params.fills.markKind, count: params.fills.count, density, radius: [params.fills.radiusMin, params.fills.radiusMax] as const, opacity: [params.fills.opacityMin, params.fills.opacityMax] as const }
                : { ...base, angle: params.fills.angle, spacing: params.fills.spacing, phase: params.fills.phase, continuous: params.fills.continuous, hatchScope: params.fills.hatchScope, spacingGradient: params.fills.spacingGradient, density, minSpacing: params.fills.minSpacing, maxSpacing: params.fills.maxSpacing, maxLines: params.fills.maxItems };

  return [{
    id: `fills-${params.fills.patternKind}`,
    pattern: { kind: params.fills.patternKind, options },
    opacity: 0.92,
    role: 'ink',
  }];
}

function vectorSamplesForParams(
  params: Readonly<ModuleLabParams>,
  bounds: AABB,
  field: ScalarField,
): readonly FillsVectorSample[] {
  if (params.fills.orientationMode === 'angle') return [];
  const spacing = Math.max(24, params.fills.spacing * 1.4);
  const out: FillsVectorSample[] = [];
  for (let y = bounds.minY + spacing * 0.5; y <= bounds.maxY; y += spacing) {
    for (let x = bounds.minX + spacing * 0.5; x <= bounds.maxX; x += spacing) {
      const derivatives = sampleDerivatives(field, x, y, Math.max(1, params.fills.cellSize * 0.2));
      const angle = params.fills.orientationMode === 'scalarGradient'
        ? Math.atan2(derivatives.gradient.y, derivatives.gradient.x) + params.fills.angle
        : vectorAngle(field, x, y) + params.fills.angle;
      out.push({ point: { x, y }, angle, speed: Math.max(0.1, derivatives.gradientMagnitude) });
    }
  }
  return out;
}

function vectorAngle(field: ScalarField, x: number, y: number): number {
  return (field.sample(x, y) - 0.5) * Math.PI * 2;
}

function contains(region: FillRegion, point: Vec2): boolean {
  switch (region.kind) {
    case 'rect':
      return point.x >= region.rect.x && point.x <= region.rect.x + region.rect.width && point.y >= region.rect.y && point.y <= region.rect.y + region.rect.height;
    case 'aabb':
      return point.x >= region.bounds.minX && point.x <= region.bounds.maxX && point.y >= region.bounds.minY && point.y <= region.bounds.maxY;
    case 'circle':
      return Math.hypot(point.x - region.circle.center.x, point.y - region.circle.center.y) <= region.circle.radius;
    case 'polygon':
      return pointInPolygon(point, region.polygon.points);
    case 'scalarMask':
      return point.x >= region.bounds.minX && point.x <= region.bounds.maxX && point.y >= region.bounds.minY && point.y <= region.bounds.maxY && region.field.sample(point.x, point.y) >= (region.threshold ?? 0.5);
  }
}

function outlineForRegion(region: FillRegion): readonly Vec2[] {
  switch (region.kind) {
    case 'rect':
      return rectOutline(region.rect);
    case 'aabb':
    case 'scalarMask':
      return rectOutline(aabbToRect(region.bounds));
    case 'circle':
      return Array.from({ length: 96 }, (_, i) => {
        const angle = (i / 96) * Math.PI * 2;
        return {
          x: region.circle.center.x + Math.cos(angle) * region.circle.radius,
          y: region.circle.center.y + Math.sin(angle) * region.circle.radius,
        };
      });
    case 'polygon':
      return region.polygon.points;
  }
}

function rectOutline(rect: Rect): readonly Vec2[] {
  return [
    { x: rect.x, y: rect.y },
    { x: rect.x + rect.width, y: rect.y },
    { x: rect.x + rect.width, y: rect.y + rect.height },
    { x: rect.x, y: rect.y + rect.height },
  ];
}

function markInRegion(region: FillRegion, mark: MaterialMark): boolean {
  if ('center' in mark) return contains(region, mark.center);
  if ('a' in mark) return contains(region, mark.a);
  if ('points' in mark) return mark.points.some((point) => contains(region, point));
  return true;
}

function statsForScene(
  params: Readonly<ModuleLabParams>,
  result: FillResult,
  layers: readonly FillLayerRecipe[],
): readonly string[] {
  return [
    `fills: ${params.fills.patternKind}`,
    `region: ${params.fills.regionKind}`,
    `density/orient: ${params.fills.densityMode} / ${params.fills.orientationMode}`,
    `lines/points/tiles/marks: ${result.lines.length} / ${result.points.length} / ${result.tiles.length} / ${result.marks.length}`,
    `stipple/tile/mark: ${params.fills.stippleMethod} / ${params.fills.tileLattice} / ${params.fills.markKind}`,
    `clip/jitter/dropout: ${params.fills.minSegmentLength.toFixed(0)} / ${params.fills.positionJitter.toFixed(1)} / ${params.fills.dropout.toFixed(2)}`,
    `recipes: ${layers.length}`,
  ];
}

function aabbToRect(bounds: AABB): Rect {
  return {
    x: bounds.minX,
    y: bounds.minY,
    width: bounds.maxX - bounds.minX,
    height: bounds.maxY - bounds.minY,
  };
}

function insetAABB(bounds: AABB, inset: number): AABB {
  const safe = Math.min(inset, (bounds.maxX - bounds.minX) * 0.45, (bounds.maxY - bounds.minY) * 0.45);
  return {
    minX: bounds.minX + safe,
    minY: bounds.minY + safe,
    maxX: bounds.maxX - safe,
    maxY: bounds.maxY - safe,
  };
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}
