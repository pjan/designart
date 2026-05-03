import type { Rect } from '$lib/geometry';
import type { Vec2 } from '$lib/geometry';
import type { RngLike } from '$lib/random';
import type { ScalarField } from '$lib/scalarfield';
import type { ComputedField } from '../evaluate.ts';
import type { TraceConfig } from '../streamline.ts';
import type { ImportanceMapConfig } from './importance.ts';
import type { PlacementPolicyConfig } from './policies.ts';
import type { PostProcessConfig } from './post-process.ts';

export interface CriticalPoint {
  x: number;
  y: number;
  type: 'saddle' | 'center' | 'source' | 'sink';
}

export type ImportanceResolution = number | { cols: number; rows: number };

export type SeedGenerator =
  | 'random'
  | 'halton'
  | 'jitteredGrid'
  | 'hexGrid'
  | 'phyllotaxis'
  | 'poissonDisk'
  | 'variablePoissonDisk'
  | 'edge'
  | 'path'
  | 'contour'
  | 'clustered'
  | 'criticalPoints';

export type GridAlignment =
  | { mode: 'canvas' }
  | { mode: 'angle'; angle: number }
  | { mode: 'dominantFlow'; dominantAngle: number };

export interface SeedGeneratorConfig {
  type: SeedGenerator;
  bounds: Rect;
  count?: number;
  spacing?: number;
  jitterSigma?: number;
  gridAlignment?: GridAlignment;
  rng?: RngLike;
  clusterSize?: number;
  clusterRadius?: number;
  clusterCenterGenerator?: SeedGeneratorConfig;
  edges?: Array<'top' | 'right' | 'bottom' | 'left'>;
  edgeInset?: number;
  edgeJitter?: number;
  path?: Vec2[];
  pathClosed?: boolean;
  contourScalarField?: ScalarField;
  contourField?: ComputedField;
  contourValue?: number;
  minSpacing?: number;
  maxSpacing?: number;
  criticalPoints?: CriticalPoint[];
  criticalPointRadius?: number;
  criticalPointSeedsPerPoint?: number;
}

export interface SeedGenerationContext {
  importance?: Pick<ScalarField, 'sample'>;
}

export interface StreamlinePlacementConfig {
  bounds: Rect;
  generator: SeedGeneratorConfig;
  importance?: ImportanceMapConfig;
  importanceResolution?: ImportanceResolution;
  policy: PlacementPolicyConfig;
  postProcess?: PostProcessConfig;
  integration: TraceConfig;
  rng: RngLike;
  maxStreamlines?: number;
  maxCandidates?: number;
}
