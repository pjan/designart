// ─── Segment ranges ──────────────────────────────────────────────────────────
export {
  createChunkedBlockRanges,
  createSegmentRanges,
  createSingleBodySegmentRanges,
  createSquareSegmentRanges,
  type RibbonSegmentPoint,
  type SegmentRange,
  type SegmentRangeMode,
} from './segment-ranges.ts';

// ─── Core types ──────────────────────────────────────────────────────────────
export type {
  RibbonBuildOptions,
  RibbonCapOptions,
  RibbonCapType,
  RibbonChunk,
  RibbonChunkAdjacency,
  RibbonDot,
  RibbonDotOptions,
  RibbonEdgeDisplacement,
  RibbonEdgePoint,
  RibbonEdges,
  RibbonGeometry,
  RibbonJoinOptions,
  RibbonJoinType,
  RibbonMesh,
  RibbonPolygon,
  RibbonSafeBoundsOptions,
  RibbonSafeInsetOptions,
  RibbonScalarProfile,
  RibbonSide,
  RibbonSpine,
  RibbonSpatialIndex,
  RibbonTriangulationOptions,
  RibbonVertex,
  RibbonWidthModulation,
  RibbonWidthProfile,
  RibbonWidthSample,
  TaperCurve,
} from './types.ts';

// ─── Width profiles ──────────────────────────────────────────────────────────
export {
  normalizeScalarProfile,
  normalizeWidthProfile,
  sampleRibbonWidths,
  scalarAtT,
  widthAtT,
} from './width-profiles.ts';

// ─── Geometry construction ───────────────────────────────────────────────────
export {
  buildRibbonEdges,
  buildRibbonGeometry,
  buildRibbonGeometryFromEdges,
  buildRibbonPolygon,
  simplifyRibbon,
} from './geometry.ts';

export { capPoints } from './caps.ts';
export { buildRibbonChunks } from './chunks.ts';
export { deriveRibbonChunkAdjacency } from './adjacency.ts';
export { ribbonDots } from './dots.ts';
export { triangulateRibbon, triangulateRibbonChunk } from './triangulate.ts';
export { ribbonBounds, ribbonSafeBounds, ribbonSafeInset } from './bounds.ts';
export { clipRibbonPolygonToAABB, clipRibbonSpineToAABB } from './clip.ts';
export { buildRibbonSpatialIndex } from './spatial-index.ts';
