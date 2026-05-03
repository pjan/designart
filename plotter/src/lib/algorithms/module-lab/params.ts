import LZString from 'lz-string';
import type { FieldType, SymmetryMode } from '$lib/flowfield';
import type { MathCurveKind } from '$lib/math';
import type {
  MaterialBlendMode,
  MaterialDitherKind,
  MaterialMaskKind,
  MaterialPresetKind,
  MaterialTransformKind,
} from '$lib/materials';
import type {
  PixelSortAxis,
  PixelSortKey,
  RasterBlendMode,
  RasterEdgeMode,
  RasterInterpolation,
} from '$lib/rasterfx';
import type {
  GridFrameMode,
  RectPlacementMode,
  SplitOrientation,
  RecursiveSubdivisionOptions,
  LayoutSceneMode,
  GridNeighborMode,
} from '$lib/layout';
import type {
  FillPatternKind,
  FillRegionKind,
  MaterialMarkFillKind,
  StippleMethod,
  TileLattice,
} from '$lib/fills';
import type { RadiusSamplerPreset } from '$lib/packing';
import type {
  AttractorKind,
  BoundaryMode,
  CellularBoundaryMode,
  CellularNeighborhood,
  DlaNeighborhood,
  DlaSpawnMode,
  ForceFalloff,
  GrayScottScalarMode,
  ParticleIntegrationMethod,
  SimulationMode,
} from '$lib/simulation';

export type ModuleLabSceneId =
  | 'scalarfield'
  | 'math'
  | 'geometry'
  | 'random'
  | 'sampling'
  | 'flowfield'
  | 'paths'
  | 'ribbons'
  | 'materials'
  | 'fills'
  | 'layout'
  | 'rasterfx'
  | 'packing'
  | 'simulation';

export type ModuleLabScalarFieldType =
  | 'perlin'
  | 'value'
  | 'white'
  | 'linearGradient'
  | 'radialGradient'
  | 'angularGradient'
  | 'distance'
  | 'sdfCircle'
  | 'sdfPolygon'
  | 'formula'
  | 'transformedNoise'
  | 'composite';

export type ModuleLabColorRamp = 'grayscale' | 'blueRed' | 'terrain' | 'ink';

export type ModuleLabMathCurve = MathCurveKind;
export type ModuleLabGeometryMode =
  | 'vec2'
  | 'vec3'
  | 'angle'
  | 'bezier'
  | 'boolean'
  | 'triangulation'
  | 'polygon'
  | 'construction'
  | 'offset'
  | 'intersection';
export type ModuleLabGeometryBooleanOperation =
  | 'union'
  | 'intersection'
  | 'difference'
  | 'xor'
  | 'clipAABB';
export type ModuleLabGeometryBooleanFixture =
  | 'overlap'
  | 'hole'
  | 'concave'
  | 'disjoint'
  | 'edgeTouching';
export type ModuleLabGeometryTriangulationKind = 'polygon' | 'delaunay';
export type ModuleLabGeometryTriangulationPolygonFixture =
  | 'convex'
  | 'concave'
  | 'hole'
  | 'disjoint'
  | 'booleanOutput';
export type ModuleLabGeometryTriangulationPointFixture =
  | 'grid'
  | 'jitteredGrid'
  | 'ring'
  | 'clustered';

export type ModuleLabRandomDistribution =
  | 'uniform'
  | 'gaussian'
  | 'triangular'
  | 'power'
  | 'exponential'
  | 'logNormal'
  | 'weighted'
  | 'categorical'
  | 'withoutReplacement'
  | 'forked';

export type ModuleLabSamplingType =
  | 'rect'
  | 'circle'
  | 'polygon'
  | 'halton'
  | 'r2'
  | 'jitteredR2'
  | 'grid'
  | 'hexGrid'
  | 'phyllotaxis'
  | 'weighted'
  | 'poisson'
  | 'variablePoisson'
  | 'bestCandidate'
  | 'rectEdge'
  | 'polyline'
  | 'contour'
  | 'voronoi'
  | 'lloyd'
  | 'clustered'
  | 'concentricRings'
  | 'polarGrid'
  | 'spiral'
  | 'lattice'
  | 'rasterMask';

export type ModuleLabSamplingVoronoiFixture = 'random' | 'jitteredGrid' | 'poisson' | 'r2';

export type ModuleLabFlowfieldType = FieldType;
export type ModuleLabSimulationMode = SimulationMode;
export type ModuleLabSimulationBoundaryMode = Exclude<BoundaryMode, 'respawn' | 'soft'>;
export type ModuleLabSimulationIntegrationMethod = ParticleIntegrationMethod;
export type ModuleLabSimulationParticleForceMode =
  | 'gravity'
  | 'attractor'
  | 'vortex'
  | 'spiral'
  | 'field'
  | 'matrix';
export type ModuleLabSimulationEmitterMode =
  | 'random'
  | 'point'
  | 'line'
  | 'circle'
  | 'ring'
  | 'grid';
export type ModuleLabSimulationForceFalloff = ForceFalloff;
export type ModuleLabSimulationCellularNeighborhood = CellularNeighborhood;
export type ModuleLabSimulationCellularBoundary = CellularBoundaryMode;
export type ModuleLabSimulationDlaNeighborhood = DlaNeighborhood;
export type ModuleLabSimulationDlaSpawnMode = DlaSpawnMode;
export type ModuleLabSimulationGrayScottPreset = 'custom' | 'coral' | 'mitosis' | 'worms';
export type ModuleLabSimulationGrayScottScalar = GrayScottScalarMode;
export type ModuleLabSimulationAttractorKind = AttractorKind;
export type ModuleLabSimulationDifferentialGrowthFixture =
  | 'noisyLoop'
  | 'circle'
  | 'ellipse'
  | 'star'
  | 'line'
  | 'arc'
  | 'spiral';

export type ModuleLabFlowfieldObstacleMode =
  | 'none'
  | 'circle'
  | 'ellipse'
  | 'box'
  | 'polygon'
  | 'customPolygon';
export type ModuleLabFlowfieldSamplerMode = 'live' | 'computed';
export type ModuleLabFlowfieldGrowthDir = 'forward' | 'backward' | 'both';
export type ModuleLabFlowfieldPlacementMode = 'direct' | 'placement';
export type ModuleLabFlowfieldSeedGenerator =
  | 'random'
  | 'halton'
  | 'jitteredGrid'
  | 'hexGrid'
  | 'phyllotaxis'
  | 'poissonDisk'
  | 'variablePoissonDisk'
  | 'edge';
export type ModuleLabFlowfieldPlacementPolicy =
  | 'acceptAll'
  | 'randomReject'
  | 'occupancyMask'
  | 'longestOfK'
  | 'jobardLefer'
  | 'farthestPoint'
  | 'hierarchical';
export type ModuleLabFlowfieldImportance =
  | 'none'
  | 'speed'
  | 'inverseSpeed'
  | 'vorticity'
  | 'divergence'
  | 'absDivergence'
  | 'curvature'
  | 'fieldCoherence'
  | 'entropy'
  | 'sdfDistance';
export type ModuleLabObstacleInfluenceMode = 'auto' | 'manual';
export type ModuleLabPathSource = 'wave' | 'loop' | 'cornered' | 'spiral';
export type ModuleLabPathSmoothKernel = 'fidenza9' | 'chaikin' | 'laplacian' | 'gaussian';
export type ModuleLabPathSimplifyAlgorithm = 'rdp' | 'visvalingam';
export type ModuleLabPathJoinType = 'miter' | 'bevel' | 'round';
export type ModuleLabRibbonWidthType =
  | 'constant'
  | 'trapezoid'
  | 'triangle'
  | 'samples'
  | 'sineModulated'
  | 'calligraphic';
export type ModuleLabRibbonTaperCurve =
  | 'linear'
  | 'smoothstep'
  | 'smootherstep'
  | 'sine'
  | 'exponential'
  | 'gaussian';
export type ModuleLabRibbonCapType = 'butt' | 'square' | 'round' | 'taper';
export type ModuleLabRibbonSegmentMode =
  | 'standard'
  | 'superBlocks'
  | 'chunkedBlocks'
  | 'square'
  | 'singleBody';
export type ModuleLabMaterialMode =
  | MaterialTransformKind
  | 'preset'
  | 'masks'
  | 'marks'
  | 'assignment'
  | 'buffer';
export type ModuleLabMaterialPreset = MaterialPresetKind;
export type ModuleLabMaterialMaskType = MaterialMaskKind;
export type ModuleLabMaterialMarkType =
  | 'speckle'
  | 'microdot'
  | 'sparkle'
  | 'scratch'
  | 'streak'
  | 'ring'
  | 'particleTrail'
  | 'pigment';
export type ModuleLabMaterialDither = MaterialDitherKind;
export type ModuleLabMaterialBlendMode = MaterialBlendMode;
export type ModuleLabRasterfxMode =
  | 'displacement'
  | 'rgbSplit'
  | 'feedback'
  | 'pixelSort'
  | 'pixelate'
  | 'posterize'
  | 'blur'
  | 'morphology'
  | 'voronoi'
  | 'analysis';
export type ModuleLabDisplacementKind = 'noise' | 'curl' | 'attractor' | 'wave' | 'lens' | 'scanline';
export type ModuleLabRasterfxSource = 'gradient' | 'checker' | 'rings' | 'noise' | 'modulePreview';
export type ModuleLabRasterfxBlendMode = RasterBlendMode;
export type ModuleLabRasterfxEdgeMode = RasterEdgeMode;
export type ModuleLabRasterfxInterpolation = RasterInterpolation;
export type ModuleLabRasterfxPixelSortAxis = PixelSortAxis;
export type ModuleLabRasterfxPixelSortKey = PixelSortKey;
export type ModuleLabFillPattern = FillPatternKind;
export type ModuleLabFillRegion = FillRegionKind;
export type ModuleLabFillDensityMode = 'constant' | 'scalarField';
export type ModuleLabFillOrientationMode = 'angle' | 'scalarGradient' | 'vectorField';
export type ModuleLabFillStippleMethod = StippleMethod;
export type ModuleLabFillTileLattice = TileLattice;
export type ModuleLabFillMaterialMark = MaterialMarkFillKind;
export type ModuleLabFillRoleStrategy = 'alternating' | 'index' | 'single';
export type ModuleLabLayoutMode = LayoutSceneMode;
export type ModuleLabLayoutFrameMode = GridFrameMode;
export type ModuleLabLayoutSplitPolicy = NonNullable<RecursiveSubdivisionOptions['splitPolicy']>;
export type ModuleLabLayoutOrientation = SplitOrientation;
export type ModuleLabLayoutPlacementMode = RectPlacementMode;
export type ModuleLabLayoutNeighborMode = GridNeighborMode;
export type ModuleLabLayoutAspect = 'any' | 'square' | 'double' | 'half';
export type ModuleLabPackingMode =
  | 'rectCircles'
  | 'circleContainer'
  | 'sdfBubbles'
  | 'polygonCircles'
  | 'siblings';
export type ModuleLabPackingCandidateFixture =
  | 'default'
  | 'uniform'
  | 'r2'
  | 'halton'
  | 'jitteredGrid'
  | 'edge'
  | 'corners'
  | 'leftBand'
  | 'diagonal'
  | 'ring'
  | 'bestClearance';
export type ModuleLabPackingSeededFixture = 'none' | 'center' | 'corners';
export type ModuleLabPackingSdfFixture = 'circle' | 'polygon' | 'ring' | 'blobs';
export type ModuleLabPackingPolygonFixture = 'convex' | 'concave' | 'star';
export type ModuleLabPackingAnimationOrder = 'attempt' | 'radiusDesc' | 'clearanceDesc';

export interface ModuleLabPointState {
  x: number;
  y: number;
}

export interface ModuleLabScalarfieldState {
  fieldType: ModuleLabScalarFieldType;
  resolution: number;
  frequency: number;
  amplitude: number;
  z: number;
  colorRamp: ModuleLabColorRamp;
  normalize: boolean;
  contourEnabled: boolean;
  contourLevels: number;
  gradientEnabled: boolean;
  gradientStep: number;
  formula: string;
}

export interface ModuleLabRandomState {
  distribution: ModuleLabRandomDistribution;
  sampleCount: number;
  streamCount: number;
  gaussianStdDev: number;
  triangularMode: number;
  powerExponent: number;
  exponentialLambda: number;
  logNormalMean: number;
  logNormalStdDev: number;
  pointRadius: number;
  showHistograms: boolean;
  showSeeds: boolean;
}

export interface ModuleLabMathState {
  curveKind: ModuleLabMathCurve;
  sampleCount: number;
  power: number;
  rangeInput: number;
  angleA: number;
  angleB: number;
  showCurve: boolean;
  showRangeTable: boolean;
  showAngleTable: boolean;
}

export interface ModuleLabGeometryState {
  mode: ModuleLabGeometryMode;
  vectorA: ModuleLabPointState;
  vectorB: ModuleLabPointState;
  origin: ModuleLabPointState;
  scale: number;
  rotation: number;
  clampLength: number;
  angleA: number;
  angleB: number;
  angleThreshold: number;
  bezierP0: ModuleLabPointState;
  bezierC0: ModuleLabPointState;
  bezierC1: ModuleLabPointState;
  bezierP1: ModuleLabPointState;
  bezierT: number;
  bezierSegments: number;
  bezierAdaptiveTolerance: number;
  booleanOperation: ModuleLabGeometryBooleanOperation;
  booleanFixture: ModuleLabGeometryBooleanFixture;
  booleanOffsetX: number;
  booleanOffsetY: number;
  booleanEpsilon: number;
  triangulationKind: ModuleLabGeometryTriangulationKind;
  triangulationPolygonFixture: ModuleLabGeometryTriangulationPolygonFixture;
  triangulationPointFixture: ModuleLabGeometryTriangulationPointFixture;
  triangulationPointCount: number;
  triangulationJitter: number;
  triangulationEpsilon: number;
  showBooleanInputs: boolean;
  showBooleanOutput: boolean;
  showBooleanHoles: boolean;
  showTriangulationInput: boolean;
  showTriangulationTriangles: boolean;
  showTriangulationVertices: boolean;
  showTriangulationHoles: boolean;
  showTriangulationHull: boolean;
  showTriangulationHalfedges: boolean;
  showBasis: boolean;
  showProjection: boolean;
  showReflection: boolean;
  showStats: boolean;
}

export interface ModuleLabSamplingState {
  type: ModuleLabSamplingType;
  voronoiFixture: ModuleLabSamplingVoronoiFixture;
  count: number;
  spacing: number;
  radius: number;
  minSpacing: number;
  maxSpacing: number;
  jitter: number;
  candidatesPerPoint: number;
  maxAttempts: number;
  contourCellSize: number;
  contourValue: number;
  clusterSize: number;
  lloydIterations: number;
  voronoiEpsilon: number;
  pointRadius: number;
  showDomain: boolean;
  showRadius: boolean;
  showVoronoiSites: boolean;
  showVoronoiCells: boolean;
  showVoronoiEdges: boolean;
  showVoronoiDelaunay: boolean;
}

export interface ModuleLabFlowfieldState {
  fieldType: ModuleLabFlowfieldType;
  samplerMode: ModuleLabFlowfieldSamplerMode;
  cellSize: number;
  symmetry: SymmetryMode;
  weight: number;
  vectorSpacing: number;
  streamlineCount: number;
  streamlineLength: number;
  maxSteps: number;
  stepSize: number;
  minStepSize: number;
  stagnationThreshold: number;
  growthDir: ModuleLabFlowfieldGrowthDir;
  noiseScale: number;
  angleMultiplier: number;
  angle: number;
  spiralRamp: number;
  frequency: number;
  frequency2: number;
  phaseOffset: number;
  warpAmount: number;
  obstacleRadius: number;
  centerX: number;
  centerY: number;
  centerX2: number;
  centerY2: number;
  formula: string;
  fbmOctaves: number;
  fbmGain: number;
  cReal: number;
  cImag: number;
  iterations: number;
  folds: number;
  harmonics: number;
  variant: string;
  portraitA: number;
  portraitB: number;
  gravityDrift: number;
  quantizeSteps: number;
  adaptiveStep: boolean;
  stepMultiplier: number;
  useFieldSpeed: boolean;
  detectLoops: boolean;
  loopCellSize: number;
  obstacleMode: ModuleLabFlowfieldObstacleMode;
  obstacleHardness: number;
  obstacleSpin: number;
  obstacleInfluenceMode: ModuleLabObstacleInfluenceMode;
  obstacleInfluenceDistance: number;
  circleCenter: ModuleLabPointState;
  circleRadius: number;
  ellipseCenter: ModuleLabPointState;
  ellipseRadiusX: number;
  ellipseRadiusY: number;
  ellipseRotation: number;
  boxCenter: ModuleLabPointState;
  boxWidth: number;
  boxHeight: number;
  polygonCenter: ModuleLabPointState;
  customPolygon: ModuleLabPointState[];
  placementMode: ModuleLabFlowfieldPlacementMode;
  seedGenerator: ModuleLabFlowfieldSeedGenerator;
  placementPolicy: ModuleLabFlowfieldPlacementPolicy;
  importance: ModuleLabFlowfieldImportance;
  placementSpacing: number;
  placementDTestRatio: number;
  placementCandidates: number;
  placementK: number;
  hierarchyLevels: number;
  showVectors: boolean;
  showStreamlines: boolean;
  showSeeds: boolean;
  showObstacles: boolean;
  showSpeedHeatmap: boolean;
  showDivergenceHeatmap: boolean;
  showSdfHeatmap: boolean;
}

export interface ModuleLabPathsState {
  source: ModuleLabPathSource;
  closed: boolean;
  pointCount: number;
  amplitude: number;
  frequency: number;
  resampleSpacing: number;
  resampleCount: number;
  sampleT: number;
  stampSpacing: number;
  cornerThreshold: number;
  smoothKernel: ModuleLabPathSmoothKernel;
  smoothIterations: number;
  gaussianSigma: number;
  simplifyAlgorithm: ModuleLabPathSimplifyAlgorithm;
  simplifyTolerance: number;
  dashOn: number;
  dashOff: number;
  dashPhase: number;
  sliceStartT: number;
  sliceEndT: number;
  offsetDistance: number;
  fixedHalfWidth: number;
  joinType: ModuleLabPathJoinType;
  morphT: number;
  similarityResampleCount: number;
  showOriginal: boolean;
  showSmoothed: boolean;
  showResampled: boolean;
  showSimplified: boolean;
  showFrames: boolean;
  showNormals: boolean;
  showStamps: boolean;
  showDashes: boolean;
  showSlice: boolean;
  showOffsets: boolean;
  showFixedWidth: boolean;
  showMorph: boolean;
  showSimilarityTarget: boolean;
}

export interface ModuleLabRibbonsState {
  source: ModuleLabPathSource;
  spinePointCount: number;
  resampleCount: number;
  smoothIterations: number;
  widthType: ModuleLabRibbonWidthType;
  width: number;
  startWidth: number;
  endWidth: number;
  plateauStartT: number;
  plateauEndT: number;
  peakT: number;
  taperCurve: ModuleLabRibbonTaperCurve;
  modulationAmplitude: number;
  modulationWavelength: number;
  modulationPhase: number;
  nibAngle: number;
  minWidth: number;
  opacityEnabled: boolean;
  opacityStart: number;
  opacityEnd: number;
  edgeJitter: number;
  capStart: ModuleLabRibbonCapType;
  capEnd: ModuleLabRibbonCapType;
  roundSegments: number;
  segmentMode: ModuleLabRibbonSegmentMode;
  segmentCountPerSide: number;
  segmentSpan: number;
  segmentSpanVariance: number;
  centerBodyBias: number;
  segmentSymmetry: number;
  chunkMinScale: number;
  chunkMaxScale: number;
  chunkSkew: number;
  stepLength: number;
  dotSpacing: number;
  dotRadiusFromWidth: number;
  adjacencySearchRadius: number;
  spatialCellSize: number;
  clipInset: number;
  simplifyTolerance: number;
  chunkLocalV: boolean;
  showSpine: boolean;
  showEdges: boolean;
  showPolygon: boolean;
  showCaps: boolean;
  showChunks: boolean;
  showDots: boolean;
  showMesh: boolean;
  showVertices: boolean;
  showClipped: boolean;
  showSafeBounds: boolean;
  showSimplified: boolean;
  showSpatialProbe: boolean;
}

export interface ModuleLabMaterialsState {
  mode: ModuleLabMaterialMode;
  preset: ModuleLabMaterialPreset;
  maskType: ModuleLabMaterialMaskType;
  markType: ModuleLabMaterialMarkType;
  dither: ModuleLabMaterialDither;
  blendMode: ModuleLabMaterialBlendMode;
  amount: number;
  strength: number;
  opacity: number;
  spacing: number;
  radius: number;
  count: number;
  angle: number;
  jitter: number;
  scale: number;
  drybrush: boolean;
  showBase: boolean;
  showMask: boolean;
  showMarks: boolean;
  showCatalog: boolean;
}

export interface ModuleLabRasterfxState {
  mode: ModuleLabRasterfxMode;
  displacementKind: ModuleLabDisplacementKind;
  source: ModuleLabRasterfxSource;
  amount: number;
  frequency: number;
  angle: number;
  radius: number;
  blockSize: number;
  levels: number;
  feedbackPasses: number;
  blendMode: ModuleLabRasterfxBlendMode;
  edge: ModuleLabRasterfxEdgeMode;
  interpolation: ModuleLabRasterfxInterpolation;
  pixelSortAxis: ModuleLabRasterfxPixelSortAxis;
  pixelSortKey: ModuleLabRasterfxPixelSortKey;
  pixelSortThresholdMin: number;
  pixelSortThresholdMax: number;
  showSource: boolean;
  showStats: boolean;
}

export interface ModuleLabFillsState {
  patternKind: ModuleLabFillPattern;
  regionKind: ModuleLabFillRegion;
  densityMode: ModuleLabFillDensityMode;
  orientationMode: ModuleLabFillOrientationMode;
  stippleMethod: ModuleLabFillStippleMethod;
  tileLattice: ModuleLabFillTileLattice;
  markKind: ModuleLabFillMaterialMark;
  roleStrategy: ModuleLabFillRoleStrategy;
  count: number;
  spacing: number;
  angle: number;
  phase: number;
  continuous: boolean;
  hatchScope: number;
  spacingGradient: number;
  minSpacing: number;
  maxSpacing: number;
  maxItems: number;
  stripeWidth: number;
  gapWidth: number;
  cellSize: number;
  contourLevels: number;
  stepSize: number;
  maxLength: number;
  minLength: number;
  radiusMin: number;
  radiusMax: number;
  opacityMin: number;
  opacityMax: number;
  densityValue: number;
  densityMin: number;
  densityMax: number;
  invertDensity: boolean;
  inset: number;
  minSegmentLength: number;
  minSegmentLengthFraction: number;
  shortenBy: number;
  includeBoundary: boolean;
  positionJitter: number;
  angleJitter: number;
  lengthJitter: number;
  dropout: number;
  showRegion: boolean;
  showDensity: boolean;
  showOrientation: boolean;
  showLines: boolean;
  showPoints: boolean;
  showTiles: boolean;
  showMarks: boolean;
  showRecipe: boolean;
}

export interface ModuleLabLayoutState {
  mode: ModuleLabLayoutMode;
  frameMode: ModuleLabLayoutFrameMode;
  columns: number;
  rows: number;
  cellSize: number;
  originCol: number;
  originRow: number;
  subdivisionDepth: number;
  splitPolicy: ModuleLabLayoutSplitPolicy;
  splitRatio: number;
  minColumns: number;
  minRows: number;
  stripOrientation: ModuleLabLayoutOrientation;
  stripCount: number;
  mergeStart: number;
  mergeCount: number;
  skipEvery: number;
  endcapSize: number;
  doubleCap: boolean;
  atStart: boolean;
  placementMode: ModuleLabLayoutPlacementMode;
  placementCount: number;
  maxAttempts: number;
  rectMinColumns: number;
  rectMaxColumns: number;
  rectMinRows: number;
  rectMaxRows: number;
  aspect: ModuleLabLayoutAspect;
  neighborMode: ModuleLabLayoutNeighborMode;
  includeOutside: boolean;
  includeInteriorEdges: boolean;
  extendFullSpanBy: number;
  showGrid: boolean;
  showRects: boolean;
  showOccupancy: boolean;
  showFrontier: boolean;
  showAdjacency: boolean;
  showOutlines: boolean;
}

export interface ModuleLabPackingState {
  mode: ModuleLabPackingMode;
  animation: {
    order: ModuleLabPackingAnimationOrder;
    itemsPerFrame: number;
    speed: number;
    loop: boolean;
    growRadius: boolean;
  };
  count: number;
  minRadius: number;
  maxRadius: number;
  spacing: number;
  maxAttempts: number;
  maxConsecutiveRejects: number;
  centerBias: number;
  overlapProbability: number;
  radiusSampler: RadiusSamplerPreset;
  candidateSamplerFixture: ModuleLabPackingCandidateFixture;
  candidatesPerAttempt: number;
  candidateDomainRetries: number;
  shrinkToFit: boolean;
  seededCirclesFixture: ModuleLabPackingSeededFixture;
  boundsMarginRatio: number;
  circleRadiusRatio: number;
  sdfFixture: ModuleLabPackingSdfFixture;
  sdfPolygonFixture: ModuleLabPackingPolygonFixture;
  sdfRingInnerRatio: number;
  sdfBlobOffsetRatio: number;
  sdfBlobLeftRadiusRatio: number;
  sdfBlobRightRadiusRatio: number;
  polygonFixture: ModuleLabPackingPolygonFixture;
  boundaryCheckPoints: number;
  edgeInsetRatio: number;
  cornerJitterRatio: number;
  diagonalBandRatio: number;
  ringInnerRatio: number;
  ringOuterRatio: number;
  seededRadiusRatio: number;
  seededCornerInset: number;
  siblingsCount: number;
  siblingsMinRadius: number;
  siblingsMaxRadius: number;
  siblingsShuffle: boolean;
  showCircles: boolean;
  showSeededCircles: boolean;
  showClearance: boolean;
  showDomain: boolean;
  showRejectedStats: boolean;
  showEnclosingCircle: boolean;
}

export interface ModuleLabOverlayState {
  bounds: boolean;
  stats: boolean;
}

export interface ModuleLabSimulationState {
  mode: ModuleLabSimulationMode;
  count: number;
  steps: number;
  animation: {
    stepsPerFrame: number;
    speed: number;
    showTrails: boolean;
    trailFade: number;
  };
  showPoints: boolean;
  showSegments: boolean;
  showGrid: boolean;
  showStats: boolean;
  boundaryMode: ModuleLabSimulationBoundaryMode;
  dt: number;
  integrationMethod: ModuleLabSimulationIntegrationMethod;
  damping: number;
  maxSpeed: number;
  particle: {
    emitterMode: ModuleLabSimulationEmitterMode;
    forceMode: ModuleLabSimulationParticleForceMode;
    falloff: ModuleLabSimulationForceFalloff;
    forceStrength: number;
    fieldFrequency: number;
    initialSpeedMin: number;
    initialSpeedMax: number;
    radiusMin: number;
    radiusMax: number;
  };
  boids: {
    perceptionRadius: number;
    separationRadius: number;
    separationWeight: number;
    alignmentWeight: number;
    cohesionWeight: number;
    targetWeight: number;
    maxSpeed: number;
    maxForce: number;
    initialSpeedMin: number;
    initialSpeedMax: number;
    matchSpecies: boolean;
  };
  particleLife: {
    speciesCount: number;
    forceMin: number;
    forceMax: number;
    radiusMin: number;
    radiusMax: number;
    friction: number;
    maxSpeed: number;
  };
  cellular: {
    columns: number;
    rows: number;
    fill: number;
    neighborhood: ModuleLabSimulationCellularNeighborhood;
    boundary: ModuleLabSimulationCellularBoundary;
    birth: string;
    survive: string;
  };
  elementaryCa: {
    columns: number;
    rule: number;
    seedProbability: number;
    boundary: 'dead' | 'wrap';
  };
  dla: {
    columns: number;
    rows: number;
    walkerFactor: number;
    spawnMode: ModuleLabSimulationDlaSpawnMode;
    neighborhood: ModuleLabSimulationDlaNeighborhood;
    walkerStepsPerFrame: number;
    launchRadius: number;
    killRadius: number;
    stickProbability: number;
    spawnCount: number;
  };
  reactionDiffusion: {
    columns: number;
    rows: number;
    preset: ModuleLabSimulationGrayScottPreset;
    diffusionA: number;
    diffusionB: number;
    feed: number;
    kill: number;
    seedSize: number;
    scalarMode: ModuleLabSimulationGrayScottScalar;
    boundary: 'clamp' | 'wrap';
  };
  attractors: {
    kind: ModuleLabSimulationAttractorKind;
    a: number;
    b: number;
    c: number;
    d: number;
    burnIn: number;
    sampleMultiplier: number;
    scale: number;
  };
  physarum: {
    gridColumns: number;
    gridRows: number;
    sensorDistance: number;
    sensorAngle: number;
    turnSpeed: number;
    moveSpeed: number;
    depositAmount: number;
    decayRate: number;
    diffuseRadius: number;
    diffuseWeight: number;
  };
  constraints: {
    nodeCount: number;
    restLengthRatio: number;
    stiffness: number;
    iterations: number;
    waveAmplitude: number;
  };
  differentialGrowth: {
    fixture: ModuleLabSimulationDifferentialGrowthFixture;
    initialNodes: number;
    nodeCapacity: number;
    closed: boolean;
    initialRadiusRatio: number;
    aspectRatio: number;
    jitter: number;
    waveFrequency: number;
    repulsionRadius: number;
    repulsionStrength: number;
    maxEdgeLength: number;
    minEdgeLength: number;
    constraintIterations: number;
  };
  spaceColonization: {
    nodeCapacity: number;
    attractorCount: number;
    perceptionRadius: number;
    killDistance: number;
    stepLength: number;
    branchAngleLimit: number;
    maxGrowth: number;
    rootX: number;
  };
}

export interface ModuleLabParams {
  seed: number;
  scene: ModuleLabSceneId;
  canvasWidth: number;
  canvasHeight: number;
  scalarfield: ModuleLabScalarfieldState;
  math: ModuleLabMathState;
  geometry: ModuleLabGeometryState;
  random: ModuleLabRandomState;
  sampling: ModuleLabSamplingState;
  flowfield: ModuleLabFlowfieldState;
  paths: ModuleLabPathsState;
  ribbons: ModuleLabRibbonsState;
  materials: ModuleLabMaterialsState;
  rasterfx: ModuleLabRasterfxState;
  fills: ModuleLabFillsState;
  layout: ModuleLabLayoutState;
  packing: ModuleLabPackingState;
  simulation: ModuleLabSimulationState;
  overlays: ModuleLabOverlayState;
  exploreSeed: number | null;
  toJSON(): SerializedModuleLabParams;
}

export type SerializedModuleLabParams = Omit<ModuleLabParams, 'toJSON'>;

interface SerializedPayload {
  v: 1;
  p: SerializedModuleLabParams;
}

const DEFAULTS: SerializedModuleLabParams = {
  seed: 12345,
  scene: 'scalarfield',
  canvasWidth: 1024,
  canvasHeight: 1024,
  scalarfield: {
    fieldType: 'perlin',
    resolution: 180,
    frequency: 0.006,
    amplitude: 1,
    z: 0,
    colorRamp: 'terrain',
    normalize: true,
    contourEnabled: true,
    contourLevels: 8,
    gradientEnabled: true,
    gradientStep: 32,
    formula: '0.5 + 0.5 * sin(x * 0.018 + cos(y * 0.012))',
  },
  math: {
    curveKind: 'easeInOutSine',
    sampleCount: 64,
    power: 2,
    rangeInput: 1.25,
    angleA: -0.25,
    angleB: Math.PI * 2 + 0.5,
    showCurve: true,
    showRangeTable: true,
    showAngleTable: true,
  },
  geometry: {
    mode: 'vec2',
    vectorA: { x: 2, y: 1 },
    vectorB: { x: 1, y: -1.25 },
    origin: { x: 0.5, y: 0.52 },
    scale: 90,
    rotation: 0.65,
    clampLength: 1.5,
    angleA: Math.PI,
    angleB: 0,
    angleThreshold: 0.75,
    bezierP0: { x: 0.12, y: 0.78 },
    bezierC0: { x: 0.24, y: 0.18 },
    bezierC1: { x: 0.76, y: 0.18 },
    bezierP1: { x: 0.88, y: 0.78 },
    bezierT: 0.5,
    bezierSegments: 32,
    bezierAdaptiveTolerance: 0.5,
    booleanOperation: 'union',
    booleanFixture: 'overlap',
    booleanOffsetX: 0,
    booleanOffsetY: 0,
    booleanEpsilon: 1e-9,
    triangulationKind: 'polygon',
    triangulationPolygonFixture: 'hole',
    triangulationPointFixture: 'jitteredGrid',
    triangulationPointCount: 48,
    triangulationJitter: 0.28,
    triangulationEpsilon: 1e-9,
    showBooleanInputs: true,
    showBooleanOutput: true,
    showBooleanHoles: true,
    showTriangulationInput: true,
    showTriangulationTriangles: true,
    showTriangulationVertices: true,
    showTriangulationHoles: true,
    showTriangulationHull: true,
    showTriangulationHalfedges: false,
    showBasis: true,
    showProjection: true,
    showReflection: true,
    showStats: true,
  },
  random: {
    distribution: 'uniform',
    sampleCount: 360,
    streamCount: 5,
    gaussianStdDev: 0.18,
    triangularMode: 0.68,
    powerExponent: 2.35,
    exponentialLambda: 2.8,
    logNormalMean: -0.9,
    logNormalStdDev: 0.55,
    pointRadius: 3,
    showHistograms: true,
    showSeeds: true,
  },
  sampling: {
    type: 'poisson',
    voronoiFixture: 'jitteredGrid',
    count: 240,
    spacing: 42,
    radius: 360,
    minSpacing: 24,
    maxSpacing: 72,
    jitter: 4,
    candidatesPerPoint: 30,
    maxAttempts: 9000,
    contourCellSize: 32,
    contourValue: 0.5,
    clusterSize: 5,
    lloydIterations: 2,
    voronoiEpsilon: 1e-9,
    pointRadius: 4,
    showDomain: true,
    showRadius: false,
    showVoronoiSites: true,
    showVoronoiCells: true,
    showVoronoiEdges: true,
    showVoronoiDelaunay: false,
  },
  flowfield: {
    fieldType: 'perlin',
    samplerMode: 'computed',
    cellSize: 22,
    symmetry: 'none',
    weight: 1,
    vectorSpacing: 42,
    streamlineCount: 120,
    streamlineLength: 260,
    maxSteps: 420,
    stepSize: 6,
    minStepSize: 0.5,
    stagnationThreshold: 0.01,
    growthDir: 'both',
    noiseScale: 0.0012,
    angleMultiplier: 4,
    angle: 0,
    spiralRamp: 0.001,
    frequency: 0.004,
    frequency2: 0.006,
    phaseOffset: 0,
    warpAmount: 180,
    obstacleRadius: 0.16,
    centerX: 0.5,
    centerY: 0.5,
    centerX2: 0.67,
    centerY2: 0.5,
    formula: 'sin(x * 0.01) + cos(y * 0.008)',
    fbmOctaves: 4,
    fbmGain: 0.55,
    cReal: -0.7,
    cImag: 0.27,
    iterations: 4,
    folds: 5,
    harmonics: 4,
    variant: 'julia',
    portraitA: 1,
    portraitB: 1,
    gravityDrift: 0,
    quantizeSteps: 0,
    adaptiveStep: false,
    stepMultiplier: 1,
    useFieldSpeed: false,
    detectLoops: true,
    loopCellSize: 10,
    obstacleMode: 'circle',
    obstacleHardness: 0.85,
    obstacleSpin: 0.25,
    obstacleInfluenceMode: 'auto',
    obstacleInfluenceDistance: 90,
    circleCenter: { x: 0.5, y: 0.5 },
    circleRadius: 0.16,
    ellipseCenter: { x: 0.5, y: 0.5 },
    ellipseRadiusX: 0.2,
    ellipseRadiusY: 0.1,
    ellipseRotation: 0,
    boxCenter: { x: 0.5, y: 0.5 },
    boxWidth: 0.32,
    boxHeight: 0.18,
    polygonCenter: { x: 0.5, y: 0.5 },
    customPolygon: [
      { x: 0.36, y: 0.34 },
      { x: 0.64, y: 0.36 },
      { x: 0.7, y: 0.63 },
      { x: 0.42, y: 0.72 },
      { x: 0.28, y: 0.52 },
    ],
    placementMode: 'direct',
    seedGenerator: 'poissonDisk',
    placementPolicy: 'randomReject',
    importance: 'none',
    placementSpacing: 34,
    placementDTestRatio: 0.5,
    placementCandidates: 360,
    placementK: 4,
    hierarchyLevels: 3,
    showVectors: true,
    showStreamlines: true,
    showSeeds: false,
    showObstacles: true,
    showSpeedHeatmap: false,
    showDivergenceHeatmap: false,
    showSdfHeatmap: false,
  },
  paths: {
    source: 'wave',
    closed: false,
    pointCount: 18,
    amplitude: 0.28,
    frequency: 2.5,
    resampleSpacing: 34,
    resampleCount: 64,
    sampleT: 0.42,
    stampSpacing: 58,
    cornerThreshold: 0.85,
    smoothKernel: 'fidenza9',
    smoothIterations: 2,
    gaussianSigma: 1.2,
    simplifyAlgorithm: 'rdp',
    simplifyTolerance: 18,
    dashOn: 86,
    dashOff: 34,
    dashPhase: 0,
    sliceStartT: 0.18,
    sliceEndT: 0.72,
    offsetDistance: 34,
    fixedHalfWidth: 22,
    joinType: 'miter',
    morphT: 0.45,
    similarityResampleCount: 80,
    showOriginal: true,
    showSmoothed: true,
    showResampled: true,
    showSimplified: false,
    showFrames: true,
    showNormals: true,
    showStamps: true,
    showDashes: true,
    showSlice: true,
    showOffsets: true,
    showFixedWidth: false,
    showMorph: false,
    showSimilarityTarget: false,
  },
  ribbons: {
    source: 'wave',
    spinePointCount: 28,
    resampleCount: 72,
    smoothIterations: 1,
    widthType: 'trapezoid',
    width: 58,
    startWidth: 8,
    endWidth: 10,
    plateauStartT: 0.22,
    plateauEndT: 0.78,
    peakT: 0.5,
    taperCurve: 'smootherstep',
    modulationAmplitude: 10,
    modulationWavelength: 0.18,
    modulationPhase: 0,
    nibAngle: 0.6,
    minWidth: 4,
    opacityEnabled: true,
    opacityStart: 0.18,
    opacityEnd: 0.92,
    edgeJitter: 0,
    capStart: 'round',
    capEnd: 'taper',
    roundSegments: 10,
    segmentMode: 'standard',
    segmentCountPerSide: 3,
    segmentSpan: 0.22,
    segmentSpanVariance: 0.25,
    centerBodyBias: 0.3,
    segmentSymmetry: 0.7,
    chunkMinScale: 0.8,
    chunkMaxScale: 2.4,
    chunkSkew: 0.15,
    stepLength: 10,
    dotSpacing: 58,
    dotRadiusFromWidth: 0.28,
    adjacencySearchRadius: 90,
    spatialCellSize: 42,
    clipInset: 76,
    simplifyTolerance: 10,
    chunkLocalV: false,
    showSpine: true,
    showEdges: true,
    showPolygon: true,
    showCaps: true,
    showChunks: true,
    showDots: true,
    showMesh: false,
    showVertices: false,
    showClipped: false,
    showSafeBounds: true,
    showSimplified: false,
    showSpatialProbe: false,
  },
  materials: {
    mode: 'preset',
    preset: 'cyanotype',
    maskType: 'radial',
    markType: 'speckle',
    dither: 'blueNoise',
    blendMode: 'multiply',
    amount: 24,
    strength: 0.7,
    opacity: 0.55,
    spacing: 12,
    radius: 18,
    count: 420,
    angle: 0.35,
    jitter: 0.4,
    scale: 1,
    drybrush: false,
    showBase: true,
    showMask: false,
    showMarks: true,
    showCatalog: false,
  },
  rasterfx: {
    mode: 'displacement',
    displacementKind: 'noise',
    source: 'gradient',
    amount: 18,
    frequency: 0.018,
    angle: 0,
    radius: 24,
    blockSize: 8,
    levels: 4,
    feedbackPasses: 4,
    blendMode: 'screen',
    edge: 'transparent',
    interpolation: 'bilinear',
    pixelSortAxis: 'x',
    pixelSortKey: 'luminance',
    pixelSortThresholdMin: 0.2,
    pixelSortThresholdMax: 0.8,
    showSource: true,
    showStats: true,
  },
  fills: {
    patternKind: 'hatch',
    regionKind: 'polygon',
    densityMode: 'scalarField',
    orientationMode: 'angle',
    stippleMethod: 'poisson',
    tileLattice: 'hex',
    markKind: 'speckle',
    roleStrategy: 'alternating',
    count: 320,
    spacing: 32,
    angle: 0.45,
    phase: 0,
    continuous: false,
    hatchScope: 1,
    spacingGradient: 0.2,
    minSpacing: 12,
    maxSpacing: 62,
    maxItems: 900,
    stripeWidth: 18,
    gapWidth: 20,
    cellSize: 24,
    contourLevels: 7,
    stepSize: 7,
    maxLength: 180,
    minLength: 18,
    radiusMin: 1.5,
    radiusMax: 5,
    opacityMin: 0.12,
    opacityMax: 0.72,
    densityValue: 0.82,
    densityMin: 0.1,
    densityMax: 0.94,
    invertDensity: false,
    inset: 18,
    minSegmentLength: 18,
    minSegmentLengthFraction: 0,
    shortenBy: 4,
    includeBoundary: true,
    positionJitter: 2.5,
    angleJitter: 0.08,
    lengthJitter: 0.08,
    dropout: 0.08,
    showRegion: true,
    showDensity: true,
    showOrientation: false,
    showLines: true,
    showPoints: true,
    showTiles: true,
    showMarks: true,
    showRecipe: true,
  },
  layout: {
    mode: 'placement',
    frameMode: 'stretchToCellCount',
    columns: 18,
    rows: 12,
    cellSize: 42,
    originCol: 0,
    originRow: 0,
    subdivisionDepth: 3,
    splitPolicy: 'longestSide',
    splitRatio: 0.5,
    minColumns: 2,
    minRows: 2,
    stripOrientation: 'horizontal',
    stripCount: 8,
    mergeStart: 2,
    mergeCount: 3,
    skipEvery: 0,
    endcapSize: 1,
    doubleCap: true,
    atStart: false,
    placementMode: 'skyline',
    placementCount: 24,
    maxAttempts: 900,
    rectMinColumns: 1,
    rectMaxColumns: 4,
    rectMinRows: 1,
    rectMaxRows: 3,
    aspect: 'any',
    neighborMode: '4',
    includeOutside: false,
    includeInteriorEdges: false,
    extendFullSpanBy: 0,
    showGrid: true,
    showRects: true,
    showOccupancy: true,
    showFrontier: true,
    showAdjacency: true,
    showOutlines: true,
  },
  packing: {
    mode: 'rectCircles',
    animation: {
      order: 'attempt',
      itemsPerFrame: 1,
      speed: 1,
      loop: false,
      growRadius: true,
    },
    count: 72,
    minRadius: 4,
    maxRadius: 26,
    spacing: 2,
    maxAttempts: 12000,
    maxConsecutiveRejects: 2500,
    centerBias: 0,
    overlapProbability: 0,
    radiusSampler: 'grow',
    candidateSamplerFixture: 'default',
    candidatesPerAttempt: 24,
    candidateDomainRetries: 64,
    shrinkToFit: false,
    seededCirclesFixture: 'none',
    boundsMarginRatio: 0.1,
    circleRadiusRatio: 0.42,
    sdfFixture: 'circle',
    sdfPolygonFixture: 'star',
    sdfRingInnerRatio: 0.46,
    sdfBlobOffsetRatio: 0.28,
    sdfBlobLeftRadiusRatio: 0.72,
    sdfBlobRightRadiusRatio: 0.68,
    polygonFixture: 'concave',
    boundaryCheckPoints: 16,
    edgeInsetRatio: 0.08,
    cornerJitterRatio: 0.18,
    diagonalBandRatio: 0.18,
    ringInnerRatio: 0.22,
    ringOuterRatio: 0.43,
    seededRadiusRatio: 0.055,
    seededCornerInset: 0.25,
    siblingsCount: 28,
    siblingsMinRadius: 5,
    siblingsMaxRadius: 28,
    siblingsShuffle: false,
    showCircles: true,
    showSeededCircles: true,
    showClearance: false,
    showDomain: true,
    showRejectedStats: true,
    showEnclosingCircle: true,
  },
  simulation: {
    mode: 'particles',
    count: 220,
    steps: 90,
    animation: {
      stepsPerFrame: 1,
      speed: 1,
      showTrails: true,
      trailFade: 0.12,
    },
    showPoints: true,
    showSegments: true,
    showGrid: true,
    showStats: true,
    boundaryMode: 'wrap',
    dt: 1,
    integrationMethod: 'semiImplicitEuler',
    damping: 0.996,
    maxSpeed: 3,
    particle: {
      emitterMode: 'random',
      forceMode: 'gravity',
      falloff: 'linear',
      forceStrength: 0.008,
      fieldFrequency: 0.025,
      initialSpeedMin: 0.4,
      initialSpeedMax: 1.8,
      radiusMin: 1,
      radiusMax: 3,
    },
    boids: {
      perceptionRadius: 42,
      separationRadius: 18,
      separationWeight: 0.18,
      alignmentWeight: 0.04,
      cohesionWeight: 0.008,
      targetWeight: 0.0005,
      maxSpeed: 3,
      maxForce: 0.12,
      initialSpeedMin: 1,
      initialSpeedMax: 2.5,
      matchSpecies: false,
    },
    particleLife: {
      speciesCount: 4,
      forceMin: -0.06,
      forceMax: 0.09,
      radiusMin: 18,
      radiusMax: 72,
      friction: 0.94,
      maxSpeed: 4,
    },
    cellular: {
      columns: 72,
      rows: 72,
      fill: 0.37,
      neighborhood: 'moore',
      boundary: 'wrap',
      birth: '3',
      survive: '2,3',
    },
    elementaryCa: {
      columns: 128,
      rule: 110,
      seedProbability: 0,
      boundary: 'dead',
    },
    dla: {
      columns: 96,
      rows: 96,
      walkerFactor: 0.5,
      spawnMode: 'circle',
      neighborhood: '8',
      walkerStepsPerFrame: 8,
      launchRadius: 40,
      killRadius: 52,
      stickProbability: 1,
      spawnCount: 1,
    },
    reactionDiffusion: {
      columns: 96,
      rows: 96,
      preset: 'coral',
      diffusionA: 1,
      diffusionB: 0.5,
      feed: 0.055,
      kill: 0.062,
      seedSize: 16,
      scalarMode: 'b',
      boundary: 'wrap',
    },
    attractors: {
      kind: 'clifford',
      a: -1.4,
      b: 1.6,
      c: 1,
      d: 0.7,
      burnIn: 100,
      sampleMultiplier: 16,
      scale: 0.18,
    },
    physarum: {
      gridColumns: 96,
      gridRows: 96,
      sensorDistance: 10,
      sensorAngle: 0.7853981633974483,
      turnSpeed: 0.55,
      moveSpeed: 3,
      depositAmount: 1,
      decayRate: 0.02,
      diffuseRadius: 1,
      diffuseWeight: 0.45,
    },
    constraints: {
      nodeCount: 8,
      restLengthRatio: 0.09,
      stiffness: 0.85,
      iterations: 24,
      waveAmplitude: 0.1,
    },
    differentialGrowth: {
      fixture: 'noisyLoop',
      initialNodes: 18,
      nodeCapacity: 320,
      closed: true,
      initialRadiusRatio: 0.24,
      aspectRatio: 1,
      jitter: 0.18,
      waveFrequency: 5,
      repulsionRadius: 24,
      repulsionStrength: 0.35,
      maxEdgeLength: 26,
      minEdgeLength: 6,
      constraintIterations: 4,
    },
    spaceColonization: {
      nodeCapacity: 900,
      attractorCount: 360,
      perceptionRadius: 62,
      killDistance: 11,
      stepLength: 8,
      branchAngleLimit: 0.72,
      maxGrowth: 28,
      rootX: 0.5,
    },
  },
  overlays: {
    bounds: true,
    stats: true,
  },
  exploreSeed: null,
};

export function createModuleLabParams(): ModuleLabParams {
  return makeModuleLabParams(DEFAULTS);
}

export function serializeModuleLabParams(params: ModuleLabParams): string {
  const payload: SerializedPayload = { v: 1, p: params.toJSON() };
  return LZString.compressToEncodedURIComponent(JSON.stringify(payload));
}

export function deserializeModuleLabParams(raw: string): ModuleLabParams {
  if (!raw) return createModuleLabParams();
  try {
    const decompressed = LZString.decompressFromEncodedURIComponent(raw);
    if (!decompressed) return createModuleLabParams();
    const parsed = JSON.parse(decompressed) as Partial<SerializedPayload>;
    if (parsed.v !== 1 || !parsed.p) return createModuleLabParams();
    return makeModuleLabParams(mergeWithDefaults(parsed.p));
  } catch {
    return createModuleLabParams();
  }
}

function makeModuleLabParams(source: SerializedModuleLabParams): ModuleLabParams {
  const data = mergeWithDefaults(source);
  return {
    ...data,
    scalarfield: { ...data.scalarfield },
    math: { ...data.math },
    geometry: {
      ...data.geometry,
      vectorA: { ...data.geometry.vectorA },
      vectorB: { ...data.geometry.vectorB },
      origin: { ...data.geometry.origin },
      bezierP0: { ...data.geometry.bezierP0 },
      bezierC0: { ...data.geometry.bezierC0 },
      bezierC1: { ...data.geometry.bezierC1 },
      bezierP1: { ...data.geometry.bezierP1 },
    },
    random: { ...data.random },
    sampling: { ...data.sampling },
    flowfield: {
      ...data.flowfield,
      circleCenter: { ...data.flowfield.circleCenter },
      ellipseCenter: { ...data.flowfield.ellipseCenter },
      boxCenter: { ...data.flowfield.boxCenter },
      polygonCenter: { ...data.flowfield.polygonCenter },
      customPolygon: data.flowfield.customPolygon.map((point) => ({ ...point })),
    },
    paths: { ...data.paths },
    ribbons: { ...data.ribbons },
    materials: { ...data.materials },
    rasterfx: { ...data.rasterfx },
    fills: { ...data.fills },
    layout: { ...data.layout },
    packing: { ...data.packing, animation: { ...data.packing.animation } },
    simulation: {
      ...data.simulation,
      animation: { ...data.simulation.animation },
    },
    overlays: { ...data.overlays },
    toJSON() {
      return {
        seed: this.seed,
        scene: this.scene,
        canvasWidth: this.canvasWidth,
        canvasHeight: this.canvasHeight,
        scalarfield: { ...this.scalarfield },
        math: { ...this.math },
        geometry: {
          ...this.geometry,
          vectorA: { ...this.geometry.vectorA },
          vectorB: { ...this.geometry.vectorB },
          origin: { ...this.geometry.origin },
          bezierP0: { ...this.geometry.bezierP0 },
          bezierC0: { ...this.geometry.bezierC0 },
          bezierC1: { ...this.geometry.bezierC1 },
          bezierP1: { ...this.geometry.bezierP1 },
        },
        random: { ...this.random },
        sampling: { ...this.sampling },
        flowfield: {
          ...this.flowfield,
          circleCenter: { ...this.flowfield.circleCenter },
          ellipseCenter: { ...this.flowfield.ellipseCenter },
          boxCenter: { ...this.flowfield.boxCenter },
          polygonCenter: { ...this.flowfield.polygonCenter },
          customPolygon: this.flowfield.customPolygon.map((point) => ({ ...point })),
        },
        paths: { ...this.paths },
        ribbons: { ...this.ribbons },
        materials: { ...this.materials },
        rasterfx: { ...this.rasterfx },
        fills: { ...this.fills },
        layout: { ...this.layout },
        packing: { ...this.packing, animation: { ...this.packing.animation } },
        simulation: {
          ...this.simulation,
          animation: { ...this.simulation.animation },
        },
        overlays: { ...this.overlays },
        exploreSeed: this.exploreSeed,
      };
    },
  };
}

function mergeWithDefaults(source: Partial<SerializedModuleLabParams>): SerializedModuleLabParams {
  return {
    ...DEFAULTS,
    ...source,
    scalarfield: {
      ...DEFAULTS.scalarfield,
      ...source.scalarfield,
    },
    math: {
      ...DEFAULTS.math,
      ...source.math,
    },
    geometry: {
      ...DEFAULTS.geometry,
      ...source.geometry,
      vectorA: {
        ...DEFAULTS.geometry.vectorA,
        ...source.geometry?.vectorA,
      },
      vectorB: {
        ...DEFAULTS.geometry.vectorB,
        ...source.geometry?.vectorB,
      },
      origin: {
        ...DEFAULTS.geometry.origin,
        ...source.geometry?.origin,
      },
      bezierP0: {
        ...DEFAULTS.geometry.bezierP0,
        ...source.geometry?.bezierP0,
      },
      bezierC0: {
        ...DEFAULTS.geometry.bezierC0,
        ...source.geometry?.bezierC0,
      },
      bezierC1: {
        ...DEFAULTS.geometry.bezierC1,
        ...source.geometry?.bezierC1,
      },
      bezierP1: {
        ...DEFAULTS.geometry.bezierP1,
        ...source.geometry?.bezierP1,
      },
    },
    random: {
      ...DEFAULTS.random,
      ...source.random,
    },
    sampling: {
      ...DEFAULTS.sampling,
      ...source.sampling,
    },
    flowfield: {
      ...DEFAULTS.flowfield,
      ...source.flowfield,
      circleCenter: {
        ...DEFAULTS.flowfield.circleCenter,
        ...source.flowfield?.circleCenter,
      },
      ellipseCenter: {
        ...DEFAULTS.flowfield.ellipseCenter,
        ...source.flowfield?.ellipseCenter,
      },
      boxCenter: {
        ...DEFAULTS.flowfield.boxCenter,
        ...source.flowfield?.boxCenter,
      },
      polygonCenter: {
        ...DEFAULTS.flowfield.polygonCenter,
        ...source.flowfield?.polygonCenter,
      },
      customPolygon:
        source.flowfield?.customPolygon?.map((point) => ({ ...point })) ??
        DEFAULTS.flowfield.customPolygon.map((point) => ({ ...point })),
    },
    paths: {
      ...DEFAULTS.paths,
      ...source.paths,
    },
    ribbons: {
      ...DEFAULTS.ribbons,
      ...source.ribbons,
    },
    materials: {
      ...DEFAULTS.materials,
      ...source.materials,
    },
    rasterfx: {
      ...DEFAULTS.rasterfx,
      ...source.rasterfx,
    },
    fills: {
      ...DEFAULTS.fills,
      ...source.fills,
    },
    layout: {
      ...DEFAULTS.layout,
      ...source.layout,
    },
    packing: {
      ...DEFAULTS.packing,
      ...source.packing,
      animation: {
        ...DEFAULTS.packing.animation,
        ...source.packing?.animation,
      },
    },
    simulation: {
      ...DEFAULTS.simulation,
      ...source.simulation,
      animation: {
        ...DEFAULTS.simulation.animation,
        ...source.simulation?.animation,
      },
      particle: {
        ...DEFAULTS.simulation.particle,
        ...source.simulation?.particle,
      },
      boids: {
        ...DEFAULTS.simulation.boids,
        ...source.simulation?.boids,
      },
      particleLife: {
        ...DEFAULTS.simulation.particleLife,
        ...source.simulation?.particleLife,
      },
      cellular: {
        ...DEFAULTS.simulation.cellular,
        ...source.simulation?.cellular,
      },
      elementaryCa: {
        ...DEFAULTS.simulation.elementaryCa,
        ...source.simulation?.elementaryCa,
      },
      dla: {
        ...DEFAULTS.simulation.dla,
        ...source.simulation?.dla,
      },
      reactionDiffusion: {
        ...DEFAULTS.simulation.reactionDiffusion,
        ...source.simulation?.reactionDiffusion,
      },
      attractors: {
        ...DEFAULTS.simulation.attractors,
        ...source.simulation?.attractors,
      },
      physarum: {
        ...DEFAULTS.simulation.physarum,
        ...source.simulation?.physarum,
      },
      constraints: {
        ...DEFAULTS.simulation.constraints,
        ...source.simulation?.constraints,
      },
      differentialGrowth: {
        ...DEFAULTS.simulation.differentialGrowth,
        ...source.simulation?.differentialGrowth,
      },
      spaceColonization: {
        ...DEFAULTS.simulation.spaceColonization,
        ...source.simulation?.spaceColonization,
      },
    },
    overlays: {
      ...DEFAULTS.overlays,
      ...source.overlays,
    },
  };
}
