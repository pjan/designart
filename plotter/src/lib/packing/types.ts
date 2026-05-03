import type { Circle, Polygon, Rect, SignedDistanceFn, Vec2 } from '$lib/geometry';
import type { RngLike } from '$lib/random';

export interface PackingRuntime {
  rng: RngLike;
}

export type PackingTerminationReason = 'count' | 'maxAttempts' | 'saturated';

export interface PackingResult<TItem> {
  readonly items: readonly TItem[];
  readonly attempts: number;
  readonly rejected: number;
  readonly coverage: number;
  readonly terminatedBy: PackingTerminationReason;
}

export interface PackedCircle extends Vec2 {
  readonly radius: number;
  readonly attempt: number;
  readonly clearance: number;
  readonly fixed?: boolean;
}

export type RadiusSamplerFn = (rng: RngLike, minRadius: number, maxRadius: number) => number;
export type RadiusSamplerPreset = 'grow' | 'uniform' | 'logUniform' | 'exponential';
export type CandidateSamplerFn = (rng: RngLike, bounds: Rect) => Vec2;
export type CandidateSelection = 'first' | 'bestClearance';

export interface CirclePackingOptions {
  readonly bounds: Rect;
  readonly count: number;
  readonly minRadius: number;
  readonly maxRadius: number;
  readonly spacing?: number;
  readonly maxAttempts?: number;
  readonly maxConsecutiveRejects?: number;
  readonly centerBias?: number;
  readonly seededCircles?: readonly Circle[];
  readonly radiusSampler?: RadiusSamplerFn | RadiusSamplerPreset;
  readonly candidateSampler?: CandidateSamplerFn;
  readonly candidateSelection?: CandidateSelection;
  readonly candidatesPerAttempt?: number;
  readonly shrinkToFit?: boolean;
  readonly overlapProbability?: number;
}

export type CircleContainerPackingOptions = Omit<CirclePackingOptions, 'bounds'>;

export type SdfBubblePackingOptions = CirclePackingOptions;

export interface PolygonPackingOptions extends Omit<CirclePackingOptions, 'bounds'> {
  readonly boundaryCheckPoints?: number;
}

export interface PackedSiblingCircle extends Vec2 {
  readonly radius: number;
}

export interface PackCircleSiblingsResult {
  readonly circles: readonly PackedSiblingCircle[];
  readonly enclosingRadius: number;
}

export type { Circle, Polygon, Rect, SignedDistanceFn, Vec2 };
