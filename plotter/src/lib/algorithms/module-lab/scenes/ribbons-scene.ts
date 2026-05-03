import type { AABB, Rect, Vec2 } from '$lib/geometry';
import {
  buildArcLengthTable,
  polylineLength,
  resampleByCount,
  smoothPolyline,
  type Polyline,
} from '$lib/paths';
import { createRandomStream } from '$lib/random';
import {
  buildRibbonChunks,
  buildRibbonGeometry,
  buildRibbonGeometryFromEdges,
  buildRibbonSpatialIndex,
  capPoints,
  clipRibbonPolygonToAABB,
  clipRibbonSpineToAABB,
  createChunkedBlockRanges,
  createSegmentRanges,
  createSingleBodySegmentRanges,
  createSquareSegmentRanges,
  deriveRibbonChunkAdjacency,
  normalizeScalarProfile,
  normalizeWidthProfile,
  ribbonBounds,
  ribbonDots,
  ribbonSafeBounds,
  ribbonSafeInset,
  sampleRibbonWidths,
  scalarAtT,
  simplifyRibbon,
  triangulateRibbon,
  triangulateRibbonChunk,
  widthAtT,
  type RibbonBuildOptions,
  type RibbonCapType,
  type RibbonChunk,
  type RibbonGeometry,
  type RibbonMesh,
  type RibbonScalarProfile,
  type RibbonWidthProfile,
  type SegmentRange,
} from '$lib/ribbons';
import type { ModuleLabParams, ModuleLabRibbonSegmentMode, ModuleLabRibbonTaperCurve } from '../params.ts';

export interface RibbonsSceneData {
  readonly bounds: Rect;
  readonly sourceSpine: Polyline;
  readonly spine: Polyline;
  readonly geometry: RibbonGeometry;
  readonly fromEdges: RibbonGeometry;
  readonly simplified: RibbonGeometry;
  readonly mesh: RibbonMesh;
  readonly chunkMeshes: readonly RibbonMesh[];
  readonly ranges: readonly SegmentRange[];
  readonly singleBodyRanges: readonly SegmentRange[];
  readonly squareRanges: readonly SegmentRange[];
  readonly chunkedRanges: readonly SegmentRange[];
  readonly chunks: readonly RibbonChunk[];
  readonly dots: ReturnType<typeof ribbonDots>;
  readonly capStart: readonly Vec2[];
  readonly capEnd: readonly Vec2[];
  readonly ribbonBounds: AABB;
  readonly safeBounds: AABB;
  readonly safeInset: number;
  readonly clipBox: AABB;
  readonly clippedPolygon: readonly Vec2[];
  readonly clippedSpines: readonly Polyline[];
  readonly probe: Vec2;
  readonly probeTooClose: boolean;
  readonly metrics: {
    readonly spineLength: number;
    readonly widthAtMid: number;
    readonly opacityAtMid: number | null;
    readonly sampledWidthAtMid: number;
    readonly sourcePoints: number;
    readonly spinePoints: number;
    readonly polygonPoints: number;
    readonly meshVertices: number;
    readonly meshTriangles: number;
    readonly chunks: number;
    readonly dots: number;
    readonly ranges: number;
    readonly clippedPoints: number;
    readonly fromEdgesPoints: number;
  };
}

export function buildRibbonsScene(params: Readonly<ModuleLabParams>): RibbonsSceneData {
  const bounds = ribbonsBounds(params);
  const rawSpine = makeRibbonPath(params, bounds);
  const resampled = resampleByCount(rawSpine, {
    count: Math.max(2, Math.floor(params.ribbons.resampleCount)),
    includeEndpoints: params.ribbons.source !== 'loop',
    closed: params.ribbons.source === 'loop',
  });
  const spine = params.ribbons.smoothIterations > 0
    ? smoothPolyline(resampled, {
        kernel: 'fidenza9',
        iterations: Math.max(0, Math.floor(params.ribbons.smoothIterations)),
        trimSharpEnds: false,
      })
    : resampled;

  const widthProfile = normalizeWidthProfile(ribbonWidthProfile(params));
  const opacityProfile = params.ribbons.opacityEnabled
    ? normalizeScalarProfile(ribbonOpacityProfile(params))
    : undefined;
  const buildOptions: RibbonBuildOptions = {
    width: widthProfile,
    opacityProfile,
    minWidth: params.ribbons.minWidth,
    caps: {
      start: params.ribbons.capStart,
      end: params.ribbons.capEnd,
      roundSegments: params.ribbons.roundSegments,
    },
    edgeDisplacement: params.ribbons.edgeJitter > 0
      ? {
          fn: ({ t, side }) => {
            const phase = side === 'left' ? 0 : Math.PI * 0.73;
            return Math.sin(t * Math.PI * 2 * 8 + phase) * params.ribbons.edgeJitter;
          },
        }
      : undefined,
  };
  const geometry = buildRibbonGeometry(spine, buildOptions);
  const fromEdges = buildRibbonGeometryFromEdges(geometry.leftEdge, geometry.rightEdge);
  const simplified = simplifyRibbon(geometry, {
    tolerance: Math.max(0, params.ribbons.simplifyTolerance),
    algorithm: 'rdp',
  });
  const mesh = triangulateRibbon(geometry);
  const ranges = buildRanges(params, spine);
  const singleBodyRanges = createSingleBodySegmentRanges(spine.length);
  const squareRanges = createSquareSegmentRanges({ points: spine, width: params.ribbons.width });
  const chunkedRanges = createChunkedBlockRanges({
    pointCount: spine.length,
    width: params.ribbons.width,
    stepLength: params.ribbons.stepLength,
    chunkMinScale: params.ribbons.chunkMinScale,
    chunkMaxScale: params.ribbons.chunkMaxScale,
    chunkSkew: params.ribbons.chunkSkew,
    rnd: deterministicRangeRandom(params.seed, 'module-lab.ribbons.chunked'),
  });
  const rawChunks = buildRibbonChunks(geometry, ranges, { curveId: 'module-lab' });
  const chunks = deriveRibbonChunkAdjacency(rawChunks, {
    searchRadius: params.ribbons.adjacencySearchRadius,
    cellSize: params.ribbons.spatialCellSize,
  });
  const dots = ribbonDots(spine, chunks, {
    spacing: params.ribbons.dotSpacing,
    radiusFromWidth: params.ribbons.dotRadiusFromWidth,
  });
  const chunkMeshes = chunks.map((chunk) => triangulateRibbonChunk(chunk, {
    chunkLocalV: params.ribbons.chunkLocalV,
  }));
  const capStart = capFor(geometry, 'start', params.ribbons.capStart, params.ribbons.roundSegments);
  const capEnd = capFor(geometry, 'end', params.ribbons.capEnd, params.ribbons.roundSegments);
  const ribbonBox = ribbonBounds(geometry);
  const safeInset = ribbonSafeInset({
    borderWidth: 2,
    marginInset: 16,
    edgeBleed: 0,
    stepLength: params.ribbons.stepLength,
    width: params.ribbons.width,
  });
  const safeBounds = ribbonSafeBounds({
    canvasWidth: params.canvasWidth,
    canvasHeight: params.canvasHeight,
    borderWidth: 2,
    marginInset: 16,
    edgeBleed: 0,
    stepLength: params.ribbons.stepLength,
    width: params.ribbons.width,
  });
  const clipBox = {
    minX: bounds.x + params.ribbons.clipInset,
    minY: bounds.y + params.ribbons.clipInset,
    maxX: bounds.x + bounds.width - params.ribbons.clipInset,
    maxY: bounds.y + bounds.height - params.ribbons.clipInset,
  };
  const clippedPolygon = clipRibbonPolygonToAABB(geometry, clipBox);
  const clippedSpines = clipRibbonSpineToAABB(spine, clipBox);
  const spatialIndex = buildRibbonSpatialIndex(chunks, { cellSize: params.ribbons.spatialCellSize });
  const probe = { x: bounds.x + bounds.width * 0.72, y: bounds.y + bounds.height * 0.42 };
  const probeTooClose = spatialIndex.isTooClose(probe, params.ribbons.width * 0.5, params.ribbons.minWidth);
  const widthSamples = sampleRibbonWidths(spine, widthProfile, opacityProfile);
  const midWidthSample = widthSamples[Math.floor(widthSamples.length * 0.5)];

  return {
    bounds,
    sourceSpine: rawSpine,
    spine,
    geometry,
    fromEdges,
    simplified,
    mesh,
    chunkMeshes,
    ranges,
    singleBodyRanges,
    squareRanges,
    chunkedRanges,
    chunks,
    dots,
    capStart,
    capEnd,
    ribbonBounds: ribbonBox,
    safeBounds,
    safeInset,
    clipBox,
    clippedPolygon,
    clippedSpines,
    probe,
    probeTooClose,
    metrics: {
      spineLength: polylineLength(spine),
      widthAtMid: widthAtT(widthProfile, 0.5),
      opacityAtMid: opacityProfile ? scalarAtT(opacityProfile, 0.5, true) : null,
      sampledWidthAtMid: midWidthSample?.width ?? 0,
      sourcePoints: rawSpine.length,
      spinePoints: spine.length,
      polygonPoints: geometry.points.length,
      meshVertices: mesh.vertices.length,
      meshTriangles: Math.floor(mesh.indices.length / 3),
      chunks: chunks.length,
      dots: dots.length,
      ranges: ranges.length,
      clippedPoints: clippedPolygon.length,
      fromEdgesPoints: fromEdges.points.length,
    },
  };
}

export function ribbonsBounds(params: Readonly<ModuleLabParams>): Rect {
  const margin = Math.max(72, Math.min(params.canvasWidth, params.canvasHeight) * 0.14);
  return {
    x: margin,
    y: margin,
    width: params.canvasWidth - margin * 2,
    height: params.canvasHeight - margin * 2,
  };
}

function buildRanges(params: Readonly<ModuleLabParams>, spine: Polyline): SegmentRange[] {
  return createSegmentRanges({
    points: spine,
    pointCount: spine.length,
    width: params.ribbons.width,
    stepLength: params.ribbons.stepLength,
    segmentMode: params.ribbons.segmentMode as ModuleLabRibbonSegmentMode,
    segmentCountPerSide: params.ribbons.segmentCountPerSide,
    segmentSpan: params.ribbons.segmentSpan,
    segmentSpanVariance: params.ribbons.segmentSpanVariance,
    centerBodyBias: params.ribbons.centerBodyBias,
    segmentSymmetry: params.ribbons.segmentSymmetry,
    chunkMinScale: params.ribbons.chunkMinScale,
    chunkMaxScale: params.ribbons.chunkMaxScale,
    chunkSkew: params.ribbons.chunkSkew,
    rnd: deterministicRangeRandom(params.seed, `module-lab.ribbons.${params.ribbons.segmentMode}`),
  });
}

function deterministicRangeRandom(seed: number, label: string): () => number {
  const stream = createRandomStream(seed, label);
  return () => stream.next();
}

function ribbonWidthProfile(params: Readonly<ModuleLabParams>): RibbonWidthProfile {
  const curve = params.ribbons.taperCurve as ModuleLabRibbonTaperCurve;
  switch (params.ribbons.widthType) {
    case 'constant':
      return { type: 'constant', width: params.ribbons.width };
    case 'triangle':
      return {
        type: 'triangle',
        maxWidth: params.ribbons.width,
        startWidth: params.ribbons.startWidth,
        endWidth: params.ribbons.endWidth,
        peakT: params.ribbons.peakT,
        curve,
      };
    case 'samples':
      return {
        type: 'samples',
        interpolation: 'smoothstep',
        samples: [
          { t: 0, width: params.ribbons.startWidth },
          { t: 0.25, width: params.ribbons.width * 0.55 },
          { t: 0.5, width: params.ribbons.width },
          { t: 0.75, width: params.ribbons.width * 0.68 },
          { t: 1, width: params.ribbons.endWidth },
        ],
      };
    case 'sineModulated':
      return {
        type: 'modulated',
        base: baseTrapezoidProfile(params),
        modulation: {
          type: 'sine',
          amplitude: params.ribbons.modulationAmplitude,
          wavelength: params.ribbons.modulationWavelength,
          phase: params.ribbons.modulationPhase,
          fadeInT: 0.08,
          fadeOutT: 0.92,
        },
      };
    case 'calligraphic':
      return {
        type: 'modulated',
        base: { type: 'constant', width: params.ribbons.width },
        modulation: {
          type: 'calligraphic',
          nibAngle: params.ribbons.nibAngle,
          maxWidth: params.ribbons.width,
          minWidth: params.ribbons.minWidth,
        },
      };
    case 'trapezoid':
    default:
      return baseTrapezoidProfile(params);
  }
}

function baseTrapezoidProfile(params: Readonly<ModuleLabParams>): RibbonWidthProfile {
  return {
    type: 'trapezoid',
    maxWidth: params.ribbons.width,
    startWidth: params.ribbons.startWidth,
    endWidth: params.ribbons.endWidth,
    plateauStartT: params.ribbons.plateauStartT,
    plateauEndT: params.ribbons.plateauEndT,
    curve: params.ribbons.taperCurve,
  };
}

function ribbonOpacityProfile(params: Readonly<ModuleLabParams>): RibbonScalarProfile {
  return {
    type: 'samples',
    interpolation: 'smoothstep',
    samples: [
      { t: 0, width: params.ribbons.opacityStart },
      { t: 0.5, width: Math.max(params.ribbons.opacityStart, params.ribbons.opacityEnd) },
      { t: 1, width: params.ribbons.opacityEnd },
    ],
  };
}

function capFor(
  geometry: RibbonGeometry,
  end: 'start' | 'end',
  cap: RibbonCapType,
  roundSegments: number,
): readonly Vec2[] {
  const left = end === 'start' ? geometry.leftEdge[0] : geometry.leftEdge[geometry.leftEdge.length - 1];
  const right = end === 'start' ? geometry.rightEdge[0] : geometry.rightEdge[geometry.rightEdge.length - 1];
  const frame = end === 'start' ? geometry.frames[0] : geometry.frames[geometry.frames.length - 1];
  if (!left || !right || !frame) return [];
  const effectiveFrame = end === 'start'
    ? frame
    : {
        ...frame,
        tangent: { x: -frame.tangent.x, y: -frame.tangent.y },
      };
  return capPoints(left, right, effectiveFrame, cap, { roundSegments });
}

function makeRibbonPath(params: Readonly<ModuleLabParams>, bounds: Rect): Polyline {
  const count = Math.max(4, Math.floor(params.ribbons.spinePointCount));
  switch (params.ribbons.source) {
    case 'loop':
      return loopPath(bounds, count);
    case 'cornered':
      return corneredPath(bounds);
    case 'spiral':
      return spiralPath(bounds, count);
    case 'wave':
    default:
      return wavePath(bounds, count);
  }
}

function wavePath(bounds: Rect, count: number): Polyline {
  return Array.from({ length: count }, (_, index) => {
    const t = count === 1 ? 0 : index / (count - 1);
    const y = bounds.y + bounds.height * (0.5 + Math.sin(t * Math.PI * 2.4) * 0.22);
    const wobble = Math.sin(t * Math.PI * 8.2) * bounds.height * 0.028;
    return { x: bounds.x + t * bounds.width, y: y + wobble };
  });
}

function loopPath(bounds: Rect, count: number): Polyline {
  const cx = bounds.x + bounds.width * 0.5;
  const cy = bounds.y + bounds.height * 0.5;
  const base = Math.min(bounds.width, bounds.height) * 0.28;
  return Array.from({ length: count }, (_, index) => {
    const a = (index / count) * Math.PI * 2;
    const r = base * (1 + Math.sin(a * 5) * 0.16 + Math.cos(a * 3) * 0.08);
    return { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r };
  });
}

function corneredPath(bounds: Rect): Polyline {
  return [
    { x: bounds.x + bounds.width * 0.08, y: bounds.y + bounds.height * 0.7 },
    { x: bounds.x + bounds.width * 0.19, y: bounds.y + bounds.height * 0.25 },
    { x: bounds.x + bounds.width * 0.44, y: bounds.y + bounds.height * 0.27 },
    { x: bounds.x + bounds.width * 0.38, y: bounds.y + bounds.height * 0.66 },
    { x: bounds.x + bounds.width * 0.64, y: bounds.y + bounds.height * 0.77 },
    { x: bounds.x + bounds.width * 0.78, y: bounds.y + bounds.height * 0.32 },
    { x: bounds.x + bounds.width * 0.93, y: bounds.y + bounds.height * 0.61 },
  ];
}

function spiralPath(bounds: Rect, count: number): Polyline {
  const cx = bounds.x + bounds.width * 0.5;
  const cy = bounds.y + bounds.height * 0.5;
  const maxR = Math.min(bounds.width, bounds.height) * 0.38;
  return Array.from({ length: count }, (_, index) => {
    const t = count === 1 ? 0 : index / (count - 1);
    const angle = t * Math.PI * 6.2;
    const radius = maxR * (0.14 + t * 0.86);
    return { x: cx + Math.cos(angle) * radius, y: cy + Math.sin(angle) * radius };
  });
}

export function ribbonArcLengthTable(scene: RibbonsSceneData) {
  return buildArcLengthTable(scene.spine);
}
