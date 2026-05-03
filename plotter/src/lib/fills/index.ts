export type {
  AabbFillRegion,
  CircleFillRegion,
  ContourFillOptions,
  CrossHatchFillOptions,
  CrossHatchPass,
  FillBoundsOptions,
  FillCatalogEntry,
  FillCatalogStatus,
  FillClippingOptions,
  FillDensitySource,
  FillJitterOptions,
  FillLayerRecipe,
  FlowHatchSeedMethod,
  FillOrientationSource,
  FillPatternConfig,
  FillPatternKind,
  FillPoint,
  FillPolyline,
  FillRegion,
  FillRegionKind,
  FillResult,
  FillRuntime,
  FillStats,
  FillTilePlacement,
  FillVectorSample,
  FillVectorSampler,
  FlowHatchFillOptions,
  HatchFillOptions,
  MaterialMarkFillKind,
  MaterialMarkFillOptions,
  PolygonFillRegion,
  RectFillRegion,
  ScalarMaskFillRegion,
  StippleFillOptions,
  StippleMethod,
  StripeFillOptions,
  TileFillOptions,
  TileLattice,
} from './types.ts';

export type {
  FillRegionOutlineOptions,
  FillSegmentClipOptions,
} from './region.ts';
export type { MarchingSquaresSegment } from './contour.ts';

export {
  FILL_CATALOG_STATUSES,
  FILL_PATTERN_KINDS,
  FILL_REGION_KINDS,
  MATERIAL_MARK_FILL_KINDS,
  STIPPLE_METHODS,
  TILE_LATTICES,
} from './types.ts';
export {
  clipPolylineToFillRegion,
  clipSegmentToFillRegion,
  fillRegionBounds,
  fillRegionContains,
  fillRegionOutline,
} from './region.ts';
export {
  acceptFillDensity,
  sampleFillDensity,
} from './density.ts';
export { sampleFillOrientation } from './orientation.ts';
export {
  emptyFillResult,
  fillLineResult,
  fillMarkResult,
  fillPointResult,
  fillTileResult,
  mergeFillResults,
} from './result.ts';
export {
  generateCrossHatchFill,
  generateHatchFill,
  generateStripeFill,
} from './hatch.ts';
export { generateStippleFill } from './stipple.ts';
export { generateTileFill } from './tile.ts';
export {
  generateContourFill,
  marchingSquaresSegments,
} from './contour.ts';
export { generateFlowHatchFill } from './flow-hatch.ts';
export { generateFill } from './generate.ts';
