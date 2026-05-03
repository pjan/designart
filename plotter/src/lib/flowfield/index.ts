export type {
  FieldType,
  FieldLayer,
  FieldLayerMeta,
  NumericMeta,
  FieldTypeFlags,
  FlowScalarSource,
} from './layers.ts';
export { FIELD_TYPES, FIELD_TYPE_SCHEMA, FIELD_TYPE_FLAGS, createDefaultLayer } from './layers.ts';
export type { FormulaPreset, FormulaCategory } from './formula.ts';
export { FORMULA_CATEGORIES, compileFormula, evalFormula } from './formula.ts';
export type {
  FieldSample,
  FieldEvalContext,
  ComputedField,
  PreparedLayerScalarSources,
  PreparedFieldLayer,
  PreparedFlowFieldContext,
} from './evaluate.ts';
export {
  evaluatePreparedLayer,
  prepareFieldLayers,
  buildField,
  sampleField,
  fieldDivergence,
} from './evaluate.ts';
export type { FieldCompositionOptions } from './compose.ts';
export { buildLayeredFn } from './compose.ts';
export type { IntegrationModifiers } from './integration.ts';
export { defaultIntegrationModifiers, applyIntegrationModifiers } from './integration.ts';
export type { SymmetryMode } from './symmetry.ts';
export { applySymmetry } from './symmetry.ts';
export type { ObstacleOptions, Obstacle } from './obstacles.ts';
export { obstacleFromShape } from './obstacles.ts';
export { SpatialHash } from './spatial-hash.ts';
export type {
  FieldSampler,
  TerminationReason,
  CallbackTerminationReason,
  StreamlinePoint,
  BaseStreamline,
  Streamline,
  StreamlineWithSamples,
  TraceContext,
  TraceCallbacks,
  TraceConfig,
} from './streamline.ts';
export { samplerFromComputedField, traceStreamline } from './streamline.ts';
export type {
  AttractorFalloff,
  PointAttractor,
  PointAttractorFieldOptions,
  StrangeAttractorFieldOptions,
  CliffordAttractorFieldOptions,
  DeJongAttractorFieldOptions,
} from './attractors.ts';
export {
  pointAttractorField,
  cliffordAttractorField,
  deJongAttractorField,
} from './attractors.ts';
export type {
  StreamlineBoundaryMode,
  StreamlineBoundaryPolicy,
  BoundaryAction,
} from './boundary.ts';
export { applyBoundaryPolicy } from './boundary.ts';
export type {
  FieldCoherenceOptions,
  FieldCoherenceResult,
} from './coherence.ts';
export {
  fieldCoherence,
  isFieldCoherent,
  isFieldCoherentDeep,
} from './coherence.ts';
export type {
  CriticalPoint,
  ImportanceResolution,
  NormalizedStreamlinePlacementConfig,
  StreamlinePlacementConfig,
  SeedGenerator,
  SeedGeneratorConfig,
  SeedGenerationContext,
  GridAlignment,
  ImportanceMapType,
  ImportanceMapConfig,
  RasterImportanceMap,
  PlacementPolicy,
  PlacementPolicyConfig,
  PlacementContext,
  PostProcessStep,
  PostProcessConfig,
  PresetRuntime,
  StreamlinePlacementPreset,
} from './placement/index.ts';
export {
  DEFAULT_IMPORTANCE_RESOLUTION,
  DEFAULT_POISSON_ATTEMPTS,
  DEFAULT_DTEST_RATIO,
  createSeeds,
  buildImportanceMap,
  placeStreamlines,
  applyPostProcess,
  generateStreamlines,
  normalizeStreamlinePlacementConfig,
  analyzeDominantFlow,
  analyzeCriticalPoints,
  evenlySpacedStreamlinesPreset,
  blueNoiseSeedsPreset,
  fiberBundlePreset,
  topographicContourPreset,
  denseParallelBandsPreset,
  hierarchicalPreset,
} from './placement/index.ts';
