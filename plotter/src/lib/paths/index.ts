export type {
  ArcLengthTable,
  ArchimedeanSpiralOptions,
  BezierPathOptions,
  BSplinePathOptions,
  CatmullRomSplineOptions,
  ClosePathOptions,
  CubicSplineOptions,
  DashPattern,
  FermatSpiralOptions,
  FrameOptions,
  LissajousOptions,
  LogarithmicSpiralOptions,
  MergePolylinesOptions,
  NormalizedPathRange,
  OffsetOptions,
  ParametricPathOptions,
  PathChunk,
  PathDistanceOptions,
  PathDuplicatePointPolicy,
  PathFrame,
  PathMergeDirection,
  PathPoint,
  PathRange,
  PathSample,
  PathSegment,
  Polyline,
  PolylineSegmentRef,
  RandomSplineSampleOptions,
  ResampleByCountOptions,
  ResampleBySpacingOptions,
  SamplingOptions,
  SimplifyOptions,
  SmoothOptions,
  SpiralPathOptions,
  StampOptions,
  SubdivideOptions,
  SuperformulaOptions,
} from './types.ts';

export {
  boundsOfPolyline,
  buildArcLengthTable,
  centroidOfPolyline,
  clonePolyline,
  containsPoint,
  polylineLength,
  signedArea,
  windingDirection,
} from './metrics.ts';
export {
  pointAtDistance,
  pointAtT,
  sampleAtDistance,
  sampleAtT,
  stampPositions,
} from './sample.ts';
export { resampleByCount, resampleBySpacing } from './resample.ts';
export {
  computeCurvatures,
  computeNormals,
  computeTangents,
  detectCorners,
  frameAtDistance,
  inflectionPoints,
  meanTangent,
  normalAtDistance,
  tangentAtDistance,
} from './frames.ts';
export { smoothPolyline } from './smooth.ts';
export {
  dashRanges,
  dashedPolyline,
  sampleContainedVertexDistances,
  simplifyPolyline,
  sliceByDistance,
  sliceByT,
  splitAtDistances,
} from './segment.ts';
export { fixedWidthEdges, offsetPolyline } from './offset.ts';
export {
  interpolatePaths,
  normalizeOrientation,
  pathSignedArea,
  reversePath,
} from './transform.ts';
export {
  directedHausdorffDistance,
  discreteFrechetDistance,
  hausdorffDistance,
} from './similarity.ts';
export { polylineFromCubicBeziers } from './bezier-path.ts';
export { bSplinePath, catmullRomSpline, cubicSpline, randomBSplineSamples } from './spline.ts';
export {
  archimedeanSpiral,
  fermatSpiral,
  lissajousPath,
  logarithmicSpiral,
  parametricPath,
  superformulaPath,
} from './parametric.ts';
export { concatenatePolylines, mergeNearbyPolylines } from './merge.ts';
export { closePath, isClosedPath, polylineToSegments } from './closed.ts';
export { subdivideChaikin } from './subdivide.ts';

