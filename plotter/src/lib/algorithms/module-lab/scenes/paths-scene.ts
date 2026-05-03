import type { AABB, Rect, Vec2 } from '$lib/geometry';
import {
  boundsOfPolyline,
  buildArcLengthTable,
  centroidOfPolyline,
  containsPoint,
  computeCurvatures,
  computeNormals,
  computeTangents,
  dashedPolyline,
  detectCorners,
  discreteFrechetDistance,
  fixedWidthEdges,
  frameAtDistance,
  hausdorffDistance,
  inflectionPoints,
  interpolatePaths,
  normalizeOrientation,
  offsetPolyline,
  pathSignedArea,
  pointAtT,
  polylineLength,
  resampleByCount,
  resampleBySpacing,
  reversePath,
  sampleAtT,
  sampleContainedVertexDistances,
  signedArea,
  simplifyPolyline,
  sliceByT,
  smoothPolyline,
  stampPositions,
  windingDirection,
  type PathFrame,
  type PathSample,
  type Polyline,
} from '$lib/paths';
import type { ModuleLabParams } from '../params.ts';

export interface PathsSceneData {
  readonly bounds: Rect;
  readonly source: Polyline;
  readonly target: Polyline;
  readonly smoothed: Polyline;
  readonly resampledSpacing: Polyline;
  readonly resampledCount: Polyline;
  readonly simplified: Polyline;
  readonly reversed: Polyline;
  readonly normalizedCcw: Polyline;
  readonly morph: Polyline;
  readonly sample: PathSample;
  readonly samplePoint: Vec2;
  readonly frame: PathFrame;
  readonly frames: readonly PathFrame[];
  readonly stamps: readonly PathFrame[];
  readonly tangents: readonly Vec2[];
  readonly normals: readonly Vec2[];
  readonly curvatures: readonly number[];
  readonly inflections: readonly PathSample[];
  readonly corners: readonly PathSample[];
  readonly dashes: readonly Polyline[];
  readonly slice: Polyline;
  readonly containedVertexSamples: readonly PathSample[];
  readonly offsetLeft: Polyline;
  readonly offsetRight: Polyline;
  readonly fixedEdges: { readonly leftEdge: Polyline; readonly rightEdge: Polyline };
  readonly metrics: {
    readonly length: number;
    readonly area: number;
    readonly pathArea: number;
    readonly winding: 'cw' | 'ccw' | 'degenerate';
    readonly centroid: Vec2;
    readonly bounds: AABB;
    readonly containsCentroid: boolean;
    readonly hausdorff: number;
    readonly frechet: number;
    readonly offsetError: string | null;
  };
}

export function buildPathsScene(params: Readonly<ModuleLabParams>): PathsSceneData {
  const bounds = pathsBounds(params);
  const source = makePath(params, bounds);
  const target = makeTargetPath(source, bounds);
  const closed = params.paths.closed;
  const table = buildArcLengthTable(source, { closed });
  const smoothed = smoothPolyline(source, {
    kernel: params.paths.smoothKernel,
    iterations: Math.max(0, Math.floor(params.paths.smoothIterations)),
    gaussianSigma: params.paths.gaussianSigma,
    trimSharpEnds: false,
  });
  const resampledSpacing = resampleBySpacing(source, {
    spacing: params.paths.resampleSpacing,
    closed,
    includeStart: true,
    includeEnd: !closed,
  });
  const resampledCount = resampleByCount(source, {
    count: Math.max(2, Math.floor(params.paths.resampleCount)),
    closed,
    includeEndpoints: !closed,
  });
  const simplified = simplifyPolyline(source, {
    algorithm: params.paths.simplifyAlgorithm,
    tolerance: params.paths.simplifyTolerance,
  });
  const sample = sampleAtT(table, params.paths.sampleT);
  const frame = frameAtDistance(table, sample.distance, { closed });
  const frames = buildFrames(table.totalLength, params);
  const stamps = stampPositions(table, {
    spacing: params.paths.stampSpacing,
    closed,
    includeStart: true,
    includeEnd: !closed,
    phase: params.paths.dashPhase,
  });
  const dashes = dashedPolyline(source, {
    on: params.paths.dashOn,
    off: params.paths.dashOff,
    phase: params.paths.dashPhase,
  }, { closed });
  const slice = sliceByT(source, {
    startT: params.paths.sliceStartT,
    endT: params.paths.sliceEndT,
  }, { closed });
  const startDistance = Math.min(params.paths.sliceStartT, params.paths.sliceEndT) * table.totalLength;
  const endDistance = Math.max(params.paths.sliceStartT, params.paths.sliceEndT) * table.totalLength;
  const containedVertexSamples = sampleContainedVertexDistances(source, { startDistance, endDistance }, { closed });
  let offsetLeft: Polyline = [];
  let offsetRight: Polyline = [];
  let offsetError: string | null = null;
  try {
    offsetLeft = offsetPolyline(source, { distance: params.paths.offsetDistance, side: 'left', joinType: params.paths.joinType });
    offsetRight = offsetPolyline(source, { distance: params.paths.offsetDistance, side: 'right', joinType: params.paths.joinType });
  } catch (error) {
    offsetError = error instanceof Error ? error.message : String(error);
  }
  const fixedEdges = fixedWidthEdges(source, params.paths.fixedHalfWidth, {
    offsetFn: (_point, _index, t) => Math.sin(t * Math.PI) * params.paths.fixedHalfWidth * 0.35,
  });
  const morphA = resampleByCount(source, { count: params.paths.resampleCount, closed, includeEndpoints: !closed });
  const morphB = resampleByCount(target, { count: params.paths.resampleCount, closed, includeEndpoints: !closed });
  const morph = interpolatePaths(morphA, morphB, params.paths.morphT);

  return {
    bounds,
    source,
    target,
    smoothed,
    resampledSpacing,
    resampledCount,
    simplified,
    reversed: reversePath(source),
    normalizedCcw: normalizeOrientation(source, 'ccw'),
    morph,
    sample,
    samplePoint: pointAtT(table, params.paths.sampleT),
    frame,
    frames,
    stamps,
    tangents: computeTangents(source, { closed }),
    normals: computeNormals(source, { closed }),
    curvatures: computeCurvatures(source, { closed }),
    inflections: inflectionPoints(source, { closed }),
    corners: detectCorners(source, params.paths.cornerThreshold, { closed }),
    dashes,
    slice,
    containedVertexSamples,
    offsetLeft,
    offsetRight,
    fixedEdges,
    metrics: {
      length: polylineLength(source, { closed }),
      area: signedArea(source),
      pathArea: pathSignedArea(source),
      winding: windingDirection(source),
      centroid: centroidOfPolyline(source),
      bounds: boundsOfPolyline(source),
      containsCentroid: containsPoint(source, centroidOfPolyline(source)),
      hausdorff: hausdorffDistance(source, target, { closed, resampleCount: params.paths.similarityResampleCount }),
      frechet: discreteFrechetDistance(source, target, { closed, resampleCount: params.paths.similarityResampleCount }),
      offsetError,
    },
  };
}

export function pathsBounds(params: Readonly<ModuleLabParams>): Rect {
  const margin = Math.max(56, Math.min(params.canvasWidth, params.canvasHeight) * 0.11);
  return {
    x: margin,
    y: margin,
    width: params.canvasWidth - margin * 2,
    height: params.canvasHeight - margin * 2,
  };
}

function buildFrames(totalLength: number, params: Readonly<ModuleLabParams>): PathFrame[] {
  const count = Math.max(2, Math.min(32, Math.floor(totalLength / Math.max(16, params.paths.stampSpacing)) + 1));
  return Array.from({ length: count }, (_, index) => {
    const t = count === 1 ? 0 : index / (count - 1);
    return frameAtDistance(makePath(params, pathsBounds(params)), t * totalLength, { closed: params.paths.closed });
  });
}

function makePath(params: Readonly<ModuleLabParams>, bounds: Rect): Polyline {
  const count = Math.max(4, Math.floor(params.paths.pointCount));
  switch (params.paths.source) {
    case 'loop':
      return loopPath(bounds, count, params.paths.amplitude, params.paths.frequency);
    case 'cornered':
      return corneredPath(bounds);
    case 'spiral':
      return spiralPath(bounds, count, params.paths.frequency);
    case 'wave':
    default:
      return wavePath(bounds, count, params.paths.amplitude, params.paths.frequency);
  }
}

function wavePath(bounds: Rect, count: number, amplitude: number, frequency: number): Polyline {
  return Array.from({ length: count }, (_, index) => {
    const t = count === 1 ? 0 : index / (count - 1);
    return {
      x: bounds.x + t * bounds.width,
      y: bounds.y + bounds.height * (0.5 + Math.sin(t * Math.PI * 2 * frequency) * amplitude * 0.5),
    };
  });
}

function loopPath(bounds: Rect, count: number, amplitude: number, frequency: number): Polyline {
  const cx = bounds.x + bounds.width * 0.5;
  const cy = bounds.y + bounds.height * 0.5;
  const base = Math.min(bounds.width, bounds.height) * 0.32;
  return Array.from({ length: count }, (_, index) => {
    const a = (index / count) * Math.PI * 2;
    const r = base * (1 + Math.sin(a * frequency) * amplitude * 0.45);
    return { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r };
  });
}

function corneredPath(bounds: Rect): Polyline {
  return [
    { x: bounds.x + bounds.width * 0.08, y: bounds.y + bounds.height * 0.72 },
    { x: bounds.x + bounds.width * 0.18, y: bounds.y + bounds.height * 0.22 },
    { x: bounds.x + bounds.width * 0.42, y: bounds.y + bounds.height * 0.24 },
    { x: bounds.x + bounds.width * 0.37, y: bounds.y + bounds.height * 0.62 },
    { x: bounds.x + bounds.width * 0.62, y: bounds.y + bounds.height * 0.78 },
    { x: bounds.x + bounds.width * 0.78, y: bounds.y + bounds.height * 0.34 },
    { x: bounds.x + bounds.width * 0.92, y: bounds.y + bounds.height * 0.64 },
  ];
}

function spiralPath(bounds: Rect, count: number, frequency: number): Polyline {
  const cx = bounds.x + bounds.width * 0.5;
  const cy = bounds.y + bounds.height * 0.5;
  const maxR = Math.min(bounds.width, bounds.height) * 0.42;
  return Array.from({ length: count }, (_, index) => {
    const t = count === 1 ? 0 : index / (count - 1);
    const a = t * Math.PI * 2 * frequency;
    const r = maxR * t;
    return { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r };
  });
}

function makeTargetPath(source: Polyline, bounds: Rect): Polyline {
  const cx = bounds.x + bounds.width * 0.5;
  const cy = bounds.y + bounds.height * 0.5;
  return source.map((point, index) => {
    const t = source.length <= 1 ? 0 : index / (source.length - 1);
    const dx = point.x - cx;
    const dy = point.y - cy;
    const a = 0.38 + Math.sin(t * Math.PI * 2) * 0.18;
    return {
      x: cx + dx * Math.cos(a) - dy * Math.sin(a) + Math.sin(t * Math.PI * 4) * 28,
      y: cy + dx * Math.sin(a) + dy * Math.cos(a) + Math.cos(t * Math.PI * 3) * 22,
    };
  });
}
