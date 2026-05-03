import type { Rect, Shape2D, Vec2 } from '$lib/geometry';
import type { RandomStream, SeedInput } from '$lib/random';

export type ScalarSampler = (x: number, y: number, z?: number) => number;

export interface ScalarRange {
  min: number;
  max: number;
}

export type ScalarRangeKind =
  | 'unit'
  | 'signedUnit'
  | 'signedDistance'
  | 'unbounded'
  | 'unknown';

export type ScalarFieldKind =
  | 'constant'
  | 'gradient'
  | 'distance'
  | 'noise'
  | 'composite'
  | 'transform'
  | 'raster'
  | 'sdf'
  | 'formula';

export interface ScalarFieldMetadata {
  kind: ScalarFieldKind;
  rangeKind: ScalarRangeKind;
  range?: ScalarRange;
  seed?: number;
  label?: string;
}

export interface ScalarField {
  readonly sample: ScalarSampler;
  readonly metadata: ScalarFieldMetadata;
  readonly domain?: Rect;
}

export type BoundaryMode = 'clamp' | 'repeat' | 'mirror' | 'zero';
export type InterpolationMode = 'nearest' | 'linear' | 'cubic';
export type CoordinateAspectMode = 'preserve' | 'stretch';

export interface CoordinateFrame {
  scale?: number;
  scaleX?: number;
  scaleY?: number;
  offsetX?: number;
  offsetY?: number;
  offsetZ?: number;
  rotation?: number;
  aspectMode?: CoordinateAspectMode;
  boundaryMode?: BoundaryMode;
}

export interface SampleOptions {
  boundaryMode?: BoundaryMode;
  interpolation?: InterpolationMode;
}

export interface ScalarFieldRuntime {
  random?: RandomStream;
  fields?: ReadonlyMap<string, ScalarField>;
  customSamplers?: ReadonlyMap<string, ScalarSampler>;
}

export interface BaseScalarFieldConfig {
  id?: string;
  frame?: CoordinateFrame;
}

export type FalloffCurve = 'linear' | 'smoothstep' | 'smootherstep' | 'exponential' | 'inverse';

export interface ConstantFieldConfig extends BaseScalarFieldConfig {
  type: 'constant';
  value: number;
}

export interface LinearGradientFieldConfig extends BaseScalarFieldConfig {
  type: 'linearGradient';
  from: Vec2;
  to: Vec2;
  fromValue?: number;
  toValue?: number;
}

export interface RadialGradientFieldConfig extends BaseScalarFieldConfig {
  type: 'radialGradient';
  center: Vec2;
  radius: number;
  innerValue?: number;
  outerValue?: number;
  falloff?: FalloffCurve;
}

export interface AngularGradientFieldConfig extends BaseScalarFieldConfig {
  type: 'angularGradient';
  center: Vec2;
  startAngle?: number;
  turns?: number;
}

export interface DistanceFieldConfig extends BaseScalarFieldConfig {
  type: 'distance';
  point: Vec2;
  normalizeBy?: number;
  invert?: boolean;
}

export type NoiseType =
  | 'white'
  | 'value'
  | 'perlin'
  | 'improvedPerlin'
  | 'simplex';

export type CellularDistanceFunction =
  | 'euclidean'
  | 'euclideanSq'
  | 'manhattan'
  | 'chebyshev'
  | 'hybrid';

export type CellularReturnType =
  | 'cellValue'
  | 'distance'
  | 'distance2'
  | 'distance2Add'
  | 'distance2Sub'
  | 'distance2Mul'
  | 'distance2Div';

export interface CellularNoiseOptions {
  distanceFunction?: CellularDistanceFunction;
  returnType?: CellularReturnType;
  jitter?: number;
}

export interface BlobPrimitive {
  center: Vec2;
  radius: number;
  strength: number;
  falloff?: FalloffCurve;
}

export interface BlobFieldOptions {
  blobs?: readonly BlobPrimitive[];
  count?: number;
  radiusMin?: number;
  radiusMax?: number;
  strengthMin?: number;
  strengthMax?: number;
  normalize?: boolean;
}

export interface GaborNoiseOptions {
  impulseDensity?: number;
  frequency?: number;
  bandwidth?: number;
  orientation?: number;
  orientationJitter?: number;
  anisotropy?: number;
}

export interface BlueNoiseMaskOptions {
  width: number;
  height: number;
  density?: number;
  iterations?: number;
}

export interface NoiseFieldConfig extends BaseScalarFieldConfig {
  type: 'noise';
  noiseType: NoiseType;
  seed?: SeedInput;
  frequency?: number;
  amplitude?: number;
  z?: number;
  outputRange?: 'unit' | 'signedUnit';
}

export interface ScalarFieldConfigRef {
  type: 'ref';
  id: string;
}

export type FractalType =
  | 'fbm'
  | 'turbulence'
  | 'ridged'
  | 'billow'
  | 'pingPong'
  | 'hybridMultifractal';

export interface FractalFieldConfig extends BaseScalarFieldConfig {
  type: 'fractal';
  fractalType: FractalType;
  source: NoiseFieldConfig | ScalarFieldConfigRef;
  octaves?: number;
  lacunarity?: number;
  gain?: number;
  weightedStrength?: number;
  pingPongStrength?: number;
  normalize?: boolean;
}

export type DomainWarpMode = 'basic' | 'progressive' | 'independent';

export interface DomainWarpFieldConfig extends BaseScalarFieldConfig {
  type: 'domainWarp';
  source: ScalarFieldConfig | ScalarFieldConfigRef;
  warpX: ScalarFieldConfig | ScalarFieldConfigRef;
  warpY: ScalarFieldConfig | ScalarFieldConfigRef;
  amount: number;
  mode?: DomainWarpMode;
  iterations?: number;
}

export type ScalarValueTransform =
  | { type: 'remap'; from: ScalarRange; to: ScalarRange; clamp?: boolean }
  | { type: 'clamp'; min: number; max: number }
  | { type: 'saturate' }
  | { type: 'invert'; around?: number }
  | { type: 'abs' }
  | { type: 'pow'; exponent: number }
  | { type: 'gamma'; gamma: number }
  | { type: 'bias'; amount: number }
  | { type: 'gain'; amount: number }
  | { type: 'contrast'; amount: number; pivot?: number }
  | { type: 'posterize'; steps: number }
  | { type: 'threshold'; threshold: number; low?: number; high?: number }
  | { type: 'smoothstep'; edge0: number; edge1: number }
  | { type: 'smootherstep'; edge0: number; edge1: number };

export interface TransformFieldConfig extends BaseScalarFieldConfig {
  type: 'transform';
  source: ScalarFieldConfig | ScalarFieldConfigRef;
  transforms: readonly ScalarValueTransform[];
}

export type CompositeOperation =
  | 'add'
  | 'subtract'
  | 'multiply'
  | 'divide'
  | 'min'
  | 'max'
  | 'mix'
  | 'screen'
  | 'overlay'
  | 'difference'
  | 'smoothMin'
  | 'smoothMax';

export interface CompositeFieldConfig extends BaseScalarFieldConfig {
  type: 'composite';
  op: CompositeOperation;
  sources: readonly (ScalarFieldConfig | ScalarFieldConfigRef)[];
  weights?: readonly number[];
  mix?: number | ScalarFieldConfig | ScalarFieldConfigRef;
  smoothness?: number;
}

export interface RasterScalarFieldData {
  width: number;
  height: number;
  values: Float32Array;
  domain: Rect;
  range?: ScalarRange;
}

export interface RasterFieldConfig extends BaseScalarFieldConfig {
  type: 'raster';
  width: number;
  height: number;
  values: readonly number[] | Float32Array;
  domain: Rect;
  interpolation?: InterpolationMode;
  boundaryMode?: BoundaryMode;
}

export interface SdfFieldConfig extends BaseScalarFieldConfig {
  type: 'sdf';
  shape: Shape2D;
  normalizeBy?: number;
  output?: 'signedDistance' | 'insideMask' | 'outsideMask' | 'edgeBand';
  feather?: number;
  bandWidth?: number;
}

export interface ReactionDiffusionFieldConfig extends BaseScalarFieldConfig {
  type: 'reactionDiffusion';
  seed?: SeedInput;
  width: number;
  height: number;
  domain: Rect;
  model?: 'grayScott';
  feed: number;
  kill: number;
  diffusionA?: number;
  diffusionB?: number;
  iterations: number;
  output?: 'a' | 'b' | 'aMinusB' | 'bMinusA';
}

export interface FormulaFieldConfig extends BaseScalarFieldConfig {
  type: 'formula';
  expression: string;
  outputRange?: ScalarRangeKind;
  evaluatorVersion?: number;
  usesZ?: boolean;
}

export type ScalarFieldConfig =
  | ConstantFieldConfig
  | LinearGradientFieldConfig
  | RadialGradientFieldConfig
  | AngularGradientFieldConfig
  | DistanceFieldConfig
  | NoiseFieldConfig
  | CompositeFieldConfig
  | TransformFieldConfig
  | RasterFieldConfig
  | SdfFieldConfig
  | FormulaFieldConfig;

export interface ScalarFieldStats {
  min: number;
  max: number;
  mean: number;
  variance: number;
  stdDev: number;
  count: number;
  percentiles?: Record<number, number>;
}

export interface StatsOptions {
  transform?: (value: number) => number;
  percentiles?: readonly number[];
}

export interface ScalarGradient {
  x: number;
  y: number;
}

export interface ScalarDerivativeSample {
  value: number;
  gradient: ScalarGradient;
  gradientMagnitude: number;
  laplacian: number;
}

export interface WarpPointOptions {
  readonly amount: number;
  readonly scale?: number;
  readonly axis?: 'angle' | 'xy';
  readonly ySampler?: ScalarSampler | ScalarField;
}

export interface WarpPolylineOptions extends WarpPointOptions {
  readonly preserveEndpoints?: boolean;
}
