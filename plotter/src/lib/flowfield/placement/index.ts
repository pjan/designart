export type {
  CriticalPoint,
  ImportanceResolution,
  StreamlinePlacementConfig,
} from './types.ts';
export type { NormalizedStreamlinePlacementConfig } from './generate.ts';
export {
  DEFAULT_IMPORTANCE_RESOLUTION,
  generateStreamlines,
  normalizeStreamlinePlacementConfig,
} from './generate.ts';
export {
  analyzeDominantFlow,
  analyzeCriticalPoints,
} from './analysis.ts';

export type {
  SeedGenerator,
  SeedGeneratorConfig,
  SeedGenerationContext,
  GridAlignment,
} from './types.ts';
export { DEFAULT_POISSON_ATTEMPTS, createSeeds } from './seed-generators.ts';

export type {
  ImportanceMapType,
  ImportanceMapConfig,
  RasterImportanceMap,
} from './importance.ts';
export { buildImportanceMap } from './importance.ts';

export type { PlacementPolicy, PlacementPolicyConfig, PlacementContext } from './policies.ts';
export { DEFAULT_DTEST_RATIO, placeStreamlines } from './policies.ts';

export type { PostProcessStep, PostProcessConfig } from './post-process.ts';
export { applyPostProcess } from './post-process.ts';

export {
  evenlySpacedStreamlinesPreset,
  blueNoiseSeedsPreset,
  fiberBundlePreset,
  topographicContourPreset,
  denseParallelBandsPreset,
  hierarchicalPreset,
} from './presets.ts';
export type { PresetRuntime, StreamlinePlacementPreset } from './presets.ts';
