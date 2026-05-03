export type {
  BaseMaterialMark,
  CrayonLineOptions,
  CrosshatchGrainOptions,
  DirectionalLightnessOffsets,
  DotMaterialMark,
  EllipseMaterialMark,
  FilmGrainOptions,
  GrainOptions,
  LineMaterialMark,
  MaskRasterOptions,
  MaterialBlendMode,
  MaterialCatalogEntry,
  MaterialCatalogStatus,
  MaterialColor,
  MaterialColorJitter,
  MaterialDitherKind,
  MaterialDrybrushOptions,
  MaterialItemContext,
  MaterialLayerRecipe,
  MaterialMark,
  MaterialMarkKind,
  MaterialMask,
  MaterialMaskKind,
  MaterialNoiseCache,
  MaterialNoiseStats,
  MaterialPreset,
  MaterialPresetKind,
  MaterialPrintChannel,
  MaterialRuntime,
  MaterialTextureOverlayConfig,
  MaterialTransformConfig,
  MaterialTransformKind,
  PaintSandOptions,
  ParticleTrailMaterialMark,
  PencilLineOptions,
  RasterMaterialMask,
  ResolvedSurfaceMaterial,
  RgbaBuffer,
  RingMaterialMark,
  RisoLayerRecipe,
  SandAccumulationBuffer,
  SandDotBatch,
  SandDotOptions,
  WashBlobMaterialMark,
} from './types.ts';
export {
  blendRgbaBuffers,
  cloneRgbaBuffer,
  colorToRgba01,
  createRgbaBuffer,
  mapRgbaBuffer,
} from './buffer.ts';
export {
  constantMask,
  createRasterMaterialMask,
  linearMask,
  noiseMask,
  radialMask,
  rasterizeMaterialMask,
} from './masks.ts';
export {
  applyFilmGrain,
  applyGrain,
  applyLuminanceSpeckle,
  applyMezzotint,
  bufferAverageRgb,
} from './grain.ts';
export {
  applyColorRamp,
  applyTextureOverlay,
} from './texture.ts';
export { applyCanvasWeave } from './weave.ts';
export { applyVignette } from './vignette.ts';
export {
  applyBokashiGradient,
  applyEmboss,
  normalMapFromBuffer,
} from './emboss.ts';
export {
  applyDither,
  applyHalftone,
  applyRegistrationOffset,
  applyScanlines,
  separateChannels,
} from './print.ts';
export { applyGlaze, applyNeighborWash, fogMarks } from './wash.ts';
export {
  brushStreaksInAABB,
  microdotMarks,
  particleTrailMarks,
  pigmentDotsAlongSegment,
  ringTextureMarks,
  scratchMarks,
  speckleMarks,
  sparkleMarks,
} from './marks.ts';
export {
  applyDirectionalLightnessOffset,
  applyHslMaterialJitter,
  createMaterialNoiseCache,
  normalizedNoiseAt,
  tangentDirectionLabel,
} from './assignment.ts';
export { MATERIAL_CATALOG } from './catalog.ts';
export { materialPreset } from './presets.ts';
export { applyMaterialPreset, applyMaterialTransform } from './transform.ts';
export { pencilLineMarks, crayonLineMarks } from './line-media.ts';
export { applyCrosshatchGrain } from './crosshatch.ts';
export {
  createSandBuffer,
  sandDotsAlongPath,
  sandDotsAtPoints,
  paintSandDots,
  sandBufferToRgba,
} from './sand.ts';
