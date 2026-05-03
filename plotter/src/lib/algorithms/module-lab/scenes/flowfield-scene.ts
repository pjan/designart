import type { Circle, Ellipse, Polygon, Rect, Shape2D, Vec2 } from '$lib/geometry';
import {
  applySymmetry,
  buildField,
  buildLayeredFn,
  buildImportanceMap,
  createDefaultLayer,
  createSeeds,
  fieldDivergence,
  generateStreamlines,
  obstacleFromShape,
  samplerFromComputedField,
  traceStreamline,
  type ComputedField,
  type FieldLayer,
  type FieldSample,
  type FieldType,
  type ImportanceMapConfig,
  type Obstacle,
  type SeedGeneratorConfig,
  type Streamline,
} from '$lib/flowfield';
import { createRandomStream } from '$lib/random';
import { r2Points } from '$lib/sampling';
import { createScalarField } from '$lib/scalarfield';
import type { ModuleLabFlowfieldType, ModuleLabParams } from '../params.ts';

export interface FlowfieldVectorSample extends Vec2 {
  readonly angle: number;
  readonly speed: number;
}

export interface FlowfieldObstacleShape {
  readonly mode: Exclude<ModuleLabParams['flowfield']['obstacleMode'], 'none'>;
  readonly shape: Shape2D;
  readonly obstacle: Obstacle;
}

export interface FlowfieldHeatCell {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly value: number;
}

export interface FlowfieldSceneData {
  readonly bounds: Rect;
  readonly layer: FieldLayer;
  readonly computedField: ComputedField | null;
  readonly seedPoints: readonly Vec2[];
  readonly vectors: readonly FlowfieldVectorSample[];
  readonly streamlines: readonly Streamline[];
  readonly obstacleShape: FlowfieldObstacleShape | null;
  readonly speedHeatmap: readonly FlowfieldHeatCell[];
  readonly divergenceHeatmap: readonly FlowfieldHeatCell[];
  readonly sdfHeatmap: readonly FlowfieldHeatCell[];
}

export function buildFlowfieldScene(params: Readonly<ModuleLabParams>): FlowfieldSceneData {
  const bounds = flowBounds(params);
  const layer = layerForParams(params);
  const scalar = createScalarField({
    type: 'noise',
    noiseType: 'perlin',
    seed: params.seed,
    frequency: 1,
    amplitude: 1,
  });
  const obstacleShape = obstacleShapeForParams(params, bounds);
  const obstacles = obstacleShape ? [obstacleShape.obstacle] : [];
  const samplerFn = buildLayeredFn([layer], {
    canvasW: params.canvasWidth,
    canvasH: params.canvasHeight,
    scalar,
    dist: (x1, y1, x2, y2) => Math.hypot(x1 - x2, y1 - y2),
  }, obstacles);
  const requiresComputed =
    params.flowfield.samplerMode === 'computed' ||
    params.flowfield.symmetry !== 'none' ||
    params.flowfield.showDivergenceHeatmap ||
    params.flowfield.importance !== 'none';
  const computedField = requiresComputed
    ? buildField(samplerFn, params.canvasWidth, params.canvasHeight, params.flowfield.cellSize)
    : null;
  if (computedField) applySymmetry(computedField, params.flowfield.symmetry);
  const sampler = computedField ? samplerFromComputedField(computedField) : { sample: samplerFn };
  const seedPoints = seedsForParams(params, bounds, computedField, obstacles);

  return {
    bounds,
    layer,
    computedField,
    seedPoints,
    vectors: sampleVectors(sampler, bounds, params.flowfield.vectorSpacing),
    streamlines: params.flowfield.placementMode === 'placement'
      ? placementStreamlines(sampler, bounds, params, computedField, obstacles)
      : sampleStreamlines(sampler, bounds, params, seedPoints),
    obstacleShape,
    speedHeatmap: params.flowfield.showSpeedHeatmap ? speedHeatmap(sampler, bounds, params.flowfield.cellSize) : [],
    divergenceHeatmap: computedField && params.flowfield.showDivergenceHeatmap
      ? divergenceHeatmap(computedField, bounds, params.flowfield.cellSize)
      : [],
    sdfHeatmap: obstacleShape && params.flowfield.showSdfHeatmap
      ? sdfHeatmap(obstacleShape.obstacle, bounds, params.flowfield.cellSize)
      : [],
  };
}

export function flowBounds(params: Readonly<ModuleLabParams>): Rect {
  const margin = Math.max(42, Math.min(params.canvasWidth, params.canvasHeight) * 0.075);
  return {
    x: margin,
    y: margin,
    width: params.canvasWidth - margin * 2,
    height: params.canvasHeight - margin * 2,
  };
}

export function obstacleShapeForParams(
  params: Readonly<ModuleLabParams>,
  bounds = flowBounds(params),
): FlowfieldObstacleShape | null {
  const { flowfield: f } = params;
  switch (f.obstacleMode) {
    case 'none':
      return null;
    case 'circle':
      return withObstacle('circle', {
        type: 'circle',
        center: denormalizePoint(f.circleCenter, bounds),
        radius: Math.max(8, f.circleRadius * Math.min(bounds.width, bounds.height)),
      } satisfies Circle, params);
    case 'ellipse':
      return withObstacle('ellipse', {
        type: 'ellipse',
        center: denormalizePoint(f.ellipseCenter, bounds),
        rx: Math.max(8, f.ellipseRadiusX * bounds.width),
        ry: Math.max(8, f.ellipseRadiusY * bounds.height),
        rotation: f.ellipseRotation,
      } satisfies Ellipse, params);
    case 'box':
      return withObstacle('box', boxPolygon(
        denormalizePoint(f.boxCenter, bounds),
        Math.max(12, f.boxWidth * bounds.width),
        Math.max(12, f.boxHeight * bounds.height),
      ), params);
    case 'polygon':
      return withObstacle(
        'polygon',
        regularPolygon(denormalizePoint(f.polygonCenter, bounds), Math.min(bounds.width, bounds.height) * 0.17, 6),
        params,
      );
    case 'customPolygon':
      if (f.customPolygon.length < 3) return null;
      return withObstacle(
        'customPolygon',
        {
          type: 'polygon',
          points: f.customPolygon.map((point) => denormalizePoint(point, bounds)),
          cornerRadius: 0,
        } satisfies Polygon,
        params,
      );
  }
}

export function normalizePoint(point: Vec2, bounds: Rect): { x: number; y: number } {
  return {
    x: (point.x - bounds.x) / bounds.width,
    y: (point.y - bounds.y) / bounds.height,
  };
}

export function denormalizePoint(point: { x: number; y: number }, bounds: Rect): Vec2 {
  return {
    x: bounds.x + point.x * bounds.width,
    y: bounds.y + point.y * bounds.height,
  };
}

function layerForParams(params: Readonly<ModuleLabParams>): FieldLayer {
  const type = params.flowfield.fieldType as FieldType;
  const layer = createDefaultLayer(type);
  layer.weight = params.flowfield.weight;
  layer.noiseScale = params.flowfield.noiseScale;
  layer.angleMultiplier = params.flowfield.angleMultiplier;
  layer.angle = params.flowfield.angle;
  layer.spiralRamp = params.flowfield.spiralRamp;
  layer.frequency = params.flowfield.frequency;
  layer.frequency2 = params.flowfield.frequency2;
  layer.phaseOffset = params.flowfield.phaseOffset;
  layer.warpAmount = params.flowfield.warpAmount;
  layer.obstacleRadius = params.flowfield.obstacleRadius;
  layer.centerX = params.flowfield.centerX;
  layer.centerY = params.flowfield.centerY;
  layer.centerX2 = params.flowfield.centerX2;
  layer.centerY2 = params.flowfield.centerY2;
  layer.formula = params.flowfield.formula;
  layer.fbmOctaves = params.flowfield.fbmOctaves;
  layer.fbmGain = params.flowfield.fbmGain;
  layer.cReal = params.flowfield.cReal;
  layer.cImag = params.flowfield.cImag;
  layer.iterations = params.flowfield.iterations;
  layer.folds = params.flowfield.folds;
  layer.harmonics = params.flowfield.harmonics;
  layer.variant = variantForType(params.flowfield.fieldType, params.flowfield.variant);
  layer.portraitA = params.flowfield.portraitA;
  layer.portraitB = params.flowfield.portraitB;
  return layerForSupportedType(layer, params.flowfield.fieldType);
}

function layerForSupportedType(layer: FieldLayer, type: ModuleLabFlowfieldType): FieldLayer {
  layer.type = type;
  return layer;
}

function sampleVectors(
  sampler: { sample(x: number, y: number): FieldSample },
  bounds: Rect,
  spacing: number,
): readonly FlowfieldVectorSample[] {
  const step = Math.max(12, spacing);
  const vectors: FlowfieldVectorSample[] = [];
  for (let y = bounds.y + step * 0.5; y <= bounds.y + bounds.height; y += step) {
    for (let x = bounds.x + step * 0.5; x <= bounds.x + bounds.width; x += step) {
      const sample = sampler.sample(x, y);
      vectors.push({ x, y, angle: sample.angle, speed: sample.speed });
    }
  }
  return vectors;
}

function sampleStreamlines(
  sampler: { sample(x: number, y: number): FieldSample },
  bounds: Rect,
  params: Readonly<ModuleLabParams>,
  seeds: readonly Vec2[],
): readonly Streamline[] {
  return seeds.map((seed, index) => traceStreamline(sampler, seed, {
    bounds,
    maxLength: params.flowfield.streamlineLength,
    maxSteps: params.flowfield.maxSteps,
    stepSize: params.flowfield.stepSize,
    minStepSize: params.flowfield.minStepSize,
    stagnationThreshold: params.flowfield.stagnationThreshold,
    growthDir: params.flowfield.growthDir,
    modifiers: integrationModifiers(params),
    detectLoops: params.flowfield.detectLoops,
    loopCellSize: params.flowfield.loopCellSize,
  }, index));
}

function placementStreamlines(
  sampler: { sample(x: number, y: number): FieldSample },
  bounds: Rect,
  params: Readonly<ModuleLabParams>,
  field: ComputedField | null,
  obstacles: readonly Obstacle[],
): readonly Streamline[] {
  const rng = createRandomStream(params.seed, 'module-lab.flowfield.placement');
  return generateStreamlines(sampler, {
    bounds,
    generator: seedGeneratorConfig(params, bounds, field, rng),
    importance: importanceConfig(params, field, obstacles),
    importanceResolution: 42,
    policy: {
      type: params.flowfield.placementPolicy,
      dSep: params.flowfield.placementSpacing,
      dTest: params.flowfield.placementSpacing * params.flowfield.placementDTestRatio,
      k: params.flowfield.placementK,
      hierarchyLevels: params.flowfield.hierarchyLevels,
      maxStreamlines: params.flowfield.streamlineCount,
      minLength: Math.min(params.flowfield.placementSpacing, params.flowfield.streamlineLength * 0.2),
    },
    integration: {
      bounds,
      maxLength: params.flowfield.streamlineLength,
      maxSteps: params.flowfield.maxSteps,
      stepSize: params.flowfield.stepSize,
      minStepSize: params.flowfield.minStepSize,
      stagnationThreshold: params.flowfield.stagnationThreshold,
      growthDir: params.flowfield.growthDir,
      modifiers: integrationModifiers(params),
      detectLoops: params.flowfield.detectLoops,
      loopCellSize: params.flowfield.loopCellSize,
    },
    rng,
    maxStreamlines: params.flowfield.streamlineCount,
    maxCandidates: params.flowfield.placementCandidates,
  });
}

function seedsForParams(
  params: Readonly<ModuleLabParams>,
  bounds: Rect,
  field: ComputedField | null,
  obstacles: readonly Obstacle[],
): readonly Vec2[] {
  if (params.flowfield.placementMode === 'direct') {
    return r2Points({ bounds, count: Math.max(1, Math.floor(params.flowfield.streamlineCount)) });
  }
  const rng = createRandomStream(params.seed, 'module-lab.flowfield.seeds');
  const importance = importanceConfig(params, field, obstacles);
  return createSeeds(
    seedGeneratorConfig(params, bounds, field, rng),
    importance && field
      ? { importance: buildImportanceMap(importance, bounds, 42, 42) }
      : undefined,
  );
}

function seedGeneratorConfig(
  params: Readonly<ModuleLabParams>,
  bounds: Rect,
  field: ComputedField | null,
  rng: { next(): number },
): SeedGeneratorConfig {
  const base = {
    type: params.flowfield.seedGenerator,
    bounds,
    count: params.flowfield.placementCandidates,
    spacing: params.flowfield.placementSpacing,
    minSpacing: Math.max(2, params.flowfield.placementSpacing * 0.45),
    maxSpacing: params.flowfield.placementSpacing * 1.8,
    rng,
    contourField: field ?? undefined,
    contourValue: 0.5,
  };
  if (params.flowfield.seedGenerator === 'edge') {
    return { ...base, edges: ['top', 'right', 'bottom', 'left'], edgeInset: 2, edgeJitter: params.flowfield.stepSize };
  }
  return base;
}

function importanceConfig(
  params: Readonly<ModuleLabParams>,
  field: ComputedField | null,
  obstacles: readonly Obstacle[],
): ImportanceMapConfig | undefined {
  if (params.flowfield.importance === 'none') return undefined;
  return {
    type: params.flowfield.importance,
    field: field ?? undefined,
    obstacles: [...obstacles],
    normalize: 'minMax' as const,
  };
}

function integrationModifiers(params: Readonly<ModuleLabParams>) {
  return {
    gravityDrift: params.flowfield.gravityDrift,
    quantizeSteps: params.flowfield.quantizeSteps,
    adaptiveStep: params.flowfield.adaptiveStep,
    stepMultiplier: params.flowfield.stepMultiplier,
    useFieldSpeed: params.flowfield.useFieldSpeed,
  };
}

function speedHeatmap(
  sampler: { sample(x: number, y: number): FieldSample },
  bounds: Rect,
  cellSize: number,
): readonly FlowfieldHeatCell[] {
  return heatmap(bounds, cellSize, (x, y) => Math.min(1, Math.max(0, sampler.sample(x, y).speed / 2)));
}

function divergenceHeatmap(field: ComputedField, bounds: Rect, cellSize: number): readonly FlowfieldHeatCell[] {
  const sampleDist = Math.max(2, cellSize);
  return heatmap(bounds, cellSize, (x, y) => 0.5 + Math.max(-1, Math.min(1, fieldDivergence(field, x, y, sampleDist))) * 0.5);
}

function sdfHeatmap(obstacle: Obstacle, bounds: Rect, cellSize: number): readonly FlowfieldHeatCell[] {
  return heatmap(bounds, cellSize, (x, y) => {
    const d = obstacle.sdf(x, y);
    return d <= 0 ? 0 : Math.max(0, 1 - Math.min(1, d / Math.max(1, obstacle.influenceDistance)));
  });
}

function heatmap(
  bounds: Rect,
  cellSize: number,
  sample: (x: number, y: number) => number,
): readonly FlowfieldHeatCell[] {
  const size = Math.max(8, cellSize);
  const cells: FlowfieldHeatCell[] = [];
  for (let y = bounds.y; y < bounds.y + bounds.height; y += size) {
    for (let x = bounds.x; x < bounds.x + bounds.width; x += size) {
      cells.push({
        x,
        y,
        width: Math.min(size, bounds.x + bounds.width - x),
        height: Math.min(size, bounds.y + bounds.height - y),
        value: sample(x + size * 0.5, y + size * 0.5),
      });
    }
  }
  return cells;
}

function withObstacle(
  mode: FlowfieldObstacleShape['mode'],
  shape: Shape2D,
  params: Readonly<ModuleLabParams>,
): FlowfieldObstacleShape {
  return {
    mode,
    shape,
    obstacle: obstacleFromShape(shape, {
      hardness: params.flowfield.obstacleHardness,
      spin: params.flowfield.obstacleSpin,
      influenceDistance: params.flowfield.obstacleInfluenceMode === 'manual'
        ? params.flowfield.obstacleInfluenceDistance
        : undefined,
    }),
  };
}

function regularPolygon(center: Vec2, radius: number, sides: number): Polygon {
  const points = Array.from({ length: sides }, (_, index) => {
    const angle = -Math.PI / 2 + (index / sides) * Math.PI * 2;
    return {
      x: center.x + Math.cos(angle) * radius,
      y: center.y + Math.sin(angle) * radius,
    };
  });
  return { type: 'polygon', points, cornerRadius: 0 };
}

function boxPolygon(center: Vec2, width: number, height: number): Polygon {
  const hw = width * 0.5;
  const hh = height * 0.5;
  return {
    type: 'polygon',
    points: [
      { x: center.x - hw, y: center.y - hh },
      { x: center.x + hw, y: center.y - hh },
      { x: center.x + hw, y: center.y + hh },
      { x: center.x - hw, y: center.y + hh },
    ],
    cornerRadius: 0,
  };
}

function variantForType(type: ModuleLabFlowfieldType, variant: string): string {
  if (type === 'phasePortrait') {
    return ['vanDerPol', 'lorenz2d', 'lotkaVolterra'].includes(variant) ? variant : 'vanDerPol';
  }
  if (type === 'julia') return ['julia', 'mandelbrot'].includes(variant) ? variant : 'julia';
  return variant;
}
