import type { Rect, Vec2 } from '$lib/geometry';
import type { ScalarField } from '$lib/scalarfield';
import {
  clusteredPoints,
  contourPoints,
  gridPoints,
  haltonPoints,
  hexGridPoints,
  phyllotaxisPoints,
  poissonDiskPoints,
  polylinePoints,
  randomPointsInRect,
  rectEdgePoints,
  variablePoissonDiskPoints,
  weightedRejectionPoints,
  type GridAlignment as SamplingGridAlignment,
  type RectEdge,
  type SamplingRuntime,
} from '$lib/sampling';
import type { GridAlignment, SeedGenerationContext, SeedGeneratorConfig } from './types.ts';

export const DEFAULT_POISSON_ATTEMPTS = 30;

const DEFAULT_DENSITY: Pick<ScalarField, 'sample'> = {
  sample: () => 0.5,
};

function runtime(config: SeedGeneratorConfig): SamplingRuntime {
  if (!config.rng) {
    throw new Error('Seed generator requires an rng');
  }
  return { rng: config.rng };
}

function optionalRuntime(config: SeedGeneratorConfig): SamplingRuntime | undefined {
  return config.rng ? { rng: config.rng } : undefined;
}

function mapAlignment(alignment?: GridAlignment): SamplingGridAlignment | undefined {
  if (!alignment || alignment.mode === 'canvas') return { mode: 'canvas' };
  if (alignment.mode === 'angle') return alignment;
  return { mode: 'angle', angle: alignment.dominantAngle };
}

function inBounds(point: Vec2, bounds: Rect): boolean {
  return (
    point.x >= bounds.x &&
    point.x <= bounds.x + bounds.width &&
    point.y >= bounds.y &&
    point.y <= bounds.y + bounds.height
  );
}

function createRandom(config: SeedGeneratorConfig, context?: SeedGenerationContext): Vec2[] {
  const count = config.count ?? 100;
  if (!context?.importance) {
    return randomPointsInRect({ bounds: config.bounds, count }, runtime(config));
  }
  return weightedRejectionPoints({
    bounds: config.bounds,
    count,
    field: context.importance,
    maxAttempts: count * 20,
  }, runtime(config)).points;
}

function createHalton(config: SeedGeneratorConfig): Vec2[] {
  const rng = runtime(config).rng;
  return haltonPoints({
    bounds: config.bounds,
    count: config.count ?? 100,
    offset: { x: rng.next(), y: rng.next() },
  });
}

function createGrid(config: SeedGeneratorConfig, hex: boolean): Vec2[] {
  const jitterSigma = config.jitterSigma ?? 0;
  const options = {
    bounds: config.bounds,
    spacing: config.spacing ?? 20,
    count: config.count,
    jitterSigma,
    alignment: mapAlignment(config.gridAlignment),
  };
  const rt = jitterSigma > 0 ? runtime(config) : optionalRuntime(config);
  return hex ? hexGridPoints(options, rt) : gridPoints(options, rt);
}

function createPoisson(config: SeedGeneratorConfig, context?: SeedGenerationContext): Vec2[] {
  if (config.type === 'variablePoissonDisk') {
    const base = config.spacing ?? 20;
    return variablePoissonDiskPoints({
      bounds: config.bounds,
      count: config.count,
      minSpacing: config.minSpacing ?? base * 0.5,
      maxSpacing: config.maxSpacing ?? base * 2,
      density: context?.importance ?? DEFAULT_DENSITY,
      candidatesPerActive: DEFAULT_POISSON_ATTEMPTS,
    }, runtime(config)).points;
  }
  return poissonDiskPoints({
    bounds: config.bounds,
    count: config.count,
    spacing: config.spacing ?? 20,
    candidatesPerActive: DEFAULT_POISSON_ATTEMPTS,
  }, runtime(config)).points;
}

function createEdge(config: SeedGeneratorConfig): Vec2[] {
  const jitter = config.edgeJitter ?? 0;
  const rt = jitter > 0 ? runtime(config) : optionalRuntime(config);
  return rectEdgePoints({
    bounds: config.bounds,
    spacing: config.spacing ?? 20,
    edges: config.edges as RectEdge[] | undefined,
    inset: config.edgeInset,
    jitter,
  }, rt).filter((point) => inBounds(point, config.bounds));
}

function createPath(config: SeedGeneratorConfig): Vec2[] {
  return polylinePoints({
    path: config.path ?? [],
    spacing: config.spacing ?? 20,
    closed: config.pathClosed,
    bounds: config.bounds,
    includeEndpoints: true,
  });
}

function createContour(config: SeedGeneratorConfig): Vec2[] {
  const scalar = config.contourScalarField;
  if (!scalar) return [];
  const spacing = config.spacing ?? 20;
  return contourPoints({
    bounds: config.bounds,
    field: scalar,
    value: config.contourValue ?? 0.5,
    cellSize: Math.max(1, spacing * 0.5),
    spacing,
  });
}

function createClustered(config: SeedGeneratorConfig, context?: SeedGenerationContext): Vec2[] {
  const clusterSize = config.clusterSize ?? 4;
  const centerConfig = config.clusterCenterGenerator ?? {
    ...config,
    type: 'poissonDisk' as const,
    count: Math.ceil((config.count ?? 100) / clusterSize),
  };
  const centers = createSeeds(centerConfig, context);
  return clusteredPoints({
    bounds: config.bounds,
    count: config.count ?? centers.length * clusterSize,
    centers,
    clusterSize,
    radius: config.clusterRadius ?? (config.spacing ?? 20) * 0.5,
  }, runtime(config));
}

function createCriticalPoints(config: SeedGeneratorConfig): Vec2[] {
  if (!config.criticalPoints) throw new Error('criticalPoints seed generator requires criticalPoints');
  const perPoint = config.criticalPointSeedsPerPoint ?? 1;
  const radius = config.criticalPointRadius ?? 0;
  const seeds: Vec2[] = [];
  for (const point of config.criticalPoints) {
    if (perPoint <= 1 || radius <= 0) {
      seeds.push({ x: point.x, y: point.y });
      continue;
    }
    for (let i = 0; i < perPoint; i++) {
      const angle = (i / perPoint) * Math.PI * 2;
      seeds.push({ x: point.x + Math.cos(angle) * radius, y: point.y + Math.sin(angle) * radius });
    }
  }
  return seeds.filter((point) => inBounds(point, config.bounds));
}

export function createSeeds(
  config: SeedGeneratorConfig,
  context?: SeedGenerationContext,
): Vec2[] {
  switch (config.type) {
    case 'random':
      return createRandom(config, context);
    case 'halton':
      return createHalton(config);
    case 'jitteredGrid':
      return createGrid(config, false);
    case 'hexGrid':
      return createGrid(config, true);
    case 'phyllotaxis':
      return phyllotaxisPoints({ bounds: config.bounds, count: config.count ?? 100 });
    case 'poissonDisk':
    case 'variablePoissonDisk':
      return createPoisson(config, context);
    case 'edge':
      return createEdge(config);
    case 'path':
      return createPath(config);
    case 'contour':
      return createContour(config);
    case 'clustered':
      return createClustered(config, context);
    case 'criticalPoints':
      return createCriticalPoints(config);
  }
}
