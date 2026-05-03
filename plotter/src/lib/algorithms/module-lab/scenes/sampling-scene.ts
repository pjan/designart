import type { Circle, Polygon, Rect, Vec2 } from '$lib/geometry';
import { createRandomRoot } from '$lib/random';
import {
  bestCandidatePoints,
  clusteredPoints,
  concentricRingPoints,
  contourPoints,
  equalAreaRadii,
  gridPoints,
  haltonPoints,
  hexGridPoints,
  jitteredR2Points,
  latticePoints,
  phyllotaxisPoints,
  poissonDiskPoints,
  polarGridPoints,
  polylinePoints,
  r2Points,
  randomPointsInPolygon,
  randomPointsInRect,
  rectEdgePoints,
  sampleRasterMask,
  spiralPoints,
  variablePoissonDiskPoints,
  lloydRelaxation,
  voronoiDiagram,
  type VoronoiDiagram,
  type SamplingRuntime,
  weightedRejectionPoints,
  type SamplingResult,
  type WeightedPoint,
} from '$lib/sampling';
import { createScalarField, type ScalarField } from '$lib/scalarfield';
import type { ModuleLabParams, ModuleLabSamplingType } from '../params.ts';

export interface SamplingLabSceneData {
  readonly type: ModuleLabSamplingType;
  readonly bounds: Rect;
  readonly circle: Circle;
  readonly polygon: Polygon;
  readonly path: readonly Vec2[];
  readonly points: readonly WeightedPoint[];
  readonly result?: SamplingResult<WeightedPoint>;
  readonly scalarField?: ScalarField;
  readonly voronoi?: VoronoiDiagram;
}

export function buildSamplingScene(params: Readonly<ModuleLabParams>): SamplingLabSceneData {
  const bounds = samplingBounds(params);
  const circle: Circle = {
    type: 'circle',
    center: { x: bounds.x + bounds.width * 0.5, y: bounds.y + bounds.height * 0.5 },
    radius: Math.min(bounds.width, bounds.height) * 0.42,
  };
  const polygon: Polygon = {
    type: 'polygon',
    points: [
      { x: bounds.x + bounds.width * 0.5, y: bounds.y + bounds.height * 0.08 },
      { x: bounds.x + bounds.width * 0.88, y: bounds.y + bounds.height * 0.34 },
      { x: bounds.x + bounds.width * 0.76, y: bounds.y + bounds.height * 0.83 },
      { x: bounds.x + bounds.width * 0.22, y: bounds.y + bounds.height * 0.74 },
      { x: bounds.x + bounds.width * 0.12, y: bounds.y + bounds.height * 0.28 },
    ],
  };
  const path = samplingPath(bounds);
  const root = createRandomRoot(params.seed, { algorithm: 'module-lab.sampling' });
  const runtime = { rng: root.stream('sampling') };
  const scalarField = createScalarField({
    type: 'composite',
    op: 'multiply',
    sources: [
      {
        type: 'noise',
        noiseType: 'perlin',
        seed: root.seedFor('density'),
        frequency: 0.006,
        amplitude: 1,
      },
      {
        type: 'radialGradient',
        center: circle.center,
        radius: circle.radius * 1.35,
        innerValue: 1,
        outerValue: 0.08,
        falloff: 'smootherstep',
      },
    ],
  });

  const type = params.sampling.type;
  const count = Math.max(1, Math.floor(params.sampling.count));
  const spacing = Math.max(2, params.sampling.spacing);
  const maxAttempts = Math.max(count, Math.floor(params.sampling.maxAttempts));
  const candidatesPerPoint = Math.max(1, Math.floor(params.sampling.candidatesPerPoint));
  let result: SamplingResult<WeightedPoint> | undefined;
  let points: readonly WeightedPoint[];

  switch (type) {
    case 'rect':
      points = randomPointsInRect({ bounds, count }, runtime);
      break;
    case 'circle':
      points = Array.from({ length: count }, () => {
        const angle = runtime.rng.next() * Math.PI * 2;
        const radius = Math.sqrt(runtime.rng.next()) * circle.radius;
        return {
          x: circle.center.x + Math.cos(angle) * radius,
          y: circle.center.y + Math.sin(angle) * radius,
        };
      });
      break;
    case 'polygon':
      result = randomPointsInPolygon({ polygon, bounds, count, maxAttempts }, runtime) as SamplingResult<WeightedPoint>;
      points = result.points;
      break;
    case 'halton':
      points = haltonPoints({ bounds, count }, runtime);
      break;
    case 'r2':
      points = r2Points({ bounds, count });
      break;
    case 'jitteredR2':
      points = jitteredR2Points({ bounds, count, jitterScale: params.sampling.jitter / 8 });
      break;
    case 'grid':
      points = gridPoints({ bounds, spacing, jitterSigma: params.sampling.jitter }, runtime);
      break;
    case 'hexGrid':
      points = hexGridPoints({ bounds, spacing, jitterSigma: params.sampling.jitter }, runtime);
      break;
    case 'phyllotaxis':
      points = phyllotaxisPoints({ bounds, count, radius: params.sampling.radius });
      break;
    case 'weighted':
      result = weightedRejectionPoints({
        bounds,
        count,
        field: scalarField,
        normalize: 'clamp01',
        maxAttempts,
        minAcceptance: 0.02,
        maxAcceptance: 0.92,
      }, runtime) as SamplingResult<WeightedPoint>;
      points = result.points;
      break;
    case 'concentricRings': {
      const radii = equalAreaRadii({
        center: circle.center,
        minRadius: spacing,
        maxRadius: circle.radius,
        ringCount: Math.max(1, Math.min(20, Math.ceil(count / 24))),
      });
      points = concentricRingPoints({
        center: circle.center,
        radii,
        angleStep: Math.PI / 12,
        offsetAlternateRings: true,
        jitter: params.sampling.jitter,
        bounds,
      }, runtime).slice(0, count);
      break;
    }
    case 'polarGrid':
      points = polarGridPoints({
        center: circle.center,
        radialStep: spacing,
        angularStep: Math.PI / 12,
        minRadius: 0,
        maxRadius: circle.radius,
        offsetAlternateRings: true,
        jitter: params.sampling.jitter,
        bounds,
      }, runtime).slice(0, count);
      break;
    case 'spiral':
      points = spiralPoints({
        center: circle.center,
        turns: Math.max(1, count / 32),
        pointsPerTurn: 32,
        radiusStart: 0,
        radiusEnd: circle.radius,
        handedness: 'ccw',
        bounds,
      }).slice(0, count);
      break;
    case 'lattice':
      points = latticePoints({
        kind: 'triangular',
        bounds,
        spacing,
        count,
        jitterSigma: params.sampling.jitter,
      }, runtime);
      break;
    case 'rasterMask':
      result = sampleRasterMask({
        bounds,
        count,
        field: scalarField,
        normalize: 'clamp01',
        strategy: 'cdfInversion',
        threshold: 0.05,
        maxAttempts,
        minAcceptance: 0,
        maxAcceptance: 1,
      }, runtime) as SamplingResult<WeightedPoint>;
      points = result.points;
      break;
    case 'poisson':
      result = poissonDiskPoints({
        bounds,
        spacing,
        count,
        maxAttempts,
        candidatesPerActive: candidatesPerPoint,
      }, runtime);
      points = result.points;
      break;
    case 'variablePoisson':
      result = variablePoissonDiskPoints({
        bounds,
        minSpacing: params.sampling.minSpacing,
        maxSpacing: params.sampling.maxSpacing,
        density: scalarField,
        count,
        maxAttempts,
        candidatesPerActive: candidatesPerPoint,
      }, runtime);
      points = result.points;
      break;
    case 'bestCandidate':
      result = bestCandidatePoints({ bounds, count, candidatesPerPoint }, runtime);
      points = result.points;
      break;
    case 'rectEdge':
      points = rectEdgePoints({ bounds, spacing, jitter: params.sampling.jitter, inset: 6 }, runtime);
      break;
    case 'polyline':
      points = polylinePoints({ path, spacing, bounds, includeEndpoints: true });
      break;
    case 'contour':
      points = contourPoints({
        bounds,
        field: scalarField,
        value: params.sampling.contourValue,
        cellSize: params.sampling.contourCellSize,
        spacing,
      });
      break;
    case 'voronoi':
    case 'lloyd': {
      const seedPoints = voronoiFixturePoints(params, bounds, runtime);
      points = type === 'lloyd'
        ? lloydRelaxation(seedPoints, bounds, {
          iterations: params.sampling.lloydIterations,
          epsilon: params.sampling.voronoiEpsilon,
        })
        : seedPoints;
      break;
    }
    case 'clustered': {
      const centers = r2Points({ bounds, count: Math.max(1, Math.ceil(count / params.sampling.clusterSize)) });
      points = clusteredPoints({
        bounds,
        count,
        centers,
        clusterSize: params.sampling.clusterSize,
        radius: params.sampling.radius * 0.12,
      }, runtime);
      break;
    }
  }

  const voronoi = type === 'voronoi' || type === 'lloyd'
    ? voronoiDiagram(points, bounds, { epsilon: params.sampling.voronoiEpsilon })
    : undefined;

  return { type, bounds, circle, polygon, path, points, result, scalarField, voronoi };
}

function samplingBounds(params: Readonly<ModuleLabParams>): Rect {
  const margin = Math.max(48, Math.min(params.canvasWidth, params.canvasHeight) * 0.095);
  return {
    x: margin,
    y: margin,
    width: params.canvasWidth - margin * 2,
    height: params.canvasHeight - margin * 2,
  };
}

function samplingPath(bounds: Rect): readonly Vec2[] {
  return [
    { x: bounds.x + bounds.width * 0.08, y: bounds.y + bounds.height * 0.72 },
    { x: bounds.x + bounds.width * 0.2, y: bounds.y + bounds.height * 0.24 },
    { x: bounds.x + bounds.width * 0.42, y: bounds.y + bounds.height * 0.38 },
    { x: bounds.x + bounds.width * 0.58, y: bounds.y + bounds.height * 0.18 },
    { x: bounds.x + bounds.width * 0.78, y: bounds.y + bounds.height * 0.52 },
    { x: bounds.x + bounds.width * 0.92, y: bounds.y + bounds.height * 0.3 },
  ];
}

function voronoiFixturePoints(
  params: Readonly<ModuleLabParams>,
  bounds: Rect,
  runtime: SamplingRuntime,
): WeightedPoint[] {
  const count = Math.max(1, Math.floor(params.sampling.count));
  const spacing = Math.max(2, params.sampling.spacing);
  const candidatesPerPoint = Math.max(1, Math.floor(params.sampling.candidatesPerPoint));
  switch (params.sampling.voronoiFixture) {
    case 'random':
      return randomPointsInRect({ bounds, count }, runtime);
    case 'jitteredGrid':
      return gridPoints({ bounds, spacing, jitterSigma: params.sampling.jitter }, runtime).slice(0, count);
    case 'poisson':
      return poissonDiskPoints({
        bounds,
        spacing,
        count,
        maxAttempts: Math.max(count, Math.floor(params.sampling.maxAttempts)),
        candidatesPerActive: candidatesPerPoint,
      }, runtime).points;
    case 'r2':
      return r2Points({ bounds, count });
  }
}
