import type { AABB, Circle, Polygon, Rect, Vec2 } from '$lib/geometry';
import type { MaterialMark } from '$lib/materials';
import type { Polyline } from '$lib/paths';
import type { RandomStream } from '$lib/random';
import type { ScalarField } from '$lib/scalarfield';

export type FillCatalogStatus =
  | 'IMPLEMENTED'
  | 'LIGHT_EXTENSION'
  | 'HEAVY_EXTENSION'
  | 'OWNER_EXTERNAL';

export const FILL_CATALOG_STATUSES = [
  'IMPLEMENTED',
  'LIGHT_EXTENSION',
  'HEAVY_EXTENSION',
  'OWNER_EXTERNAL',
] as const satisfies readonly FillCatalogStatus[];

export interface FillCatalogEntry {
  readonly id: string;
  readonly status: FillCatalogStatus;
  readonly owner?: string;
  readonly note: string;
}

export interface FillRuntime {
  readonly rng: RandomStream;
}

export type FillRegionKind =
  | 'rect'
  | 'aabb'
  | 'circle'
  | 'polygon'
  | 'scalarMask';

export const FILL_REGION_KINDS = [
  'rect',
  'aabb',
  'circle',
  'polygon',
  'scalarMask',
] as const satisfies readonly FillRegionKind[];

export type FillRegion =
  | RectFillRegion
  | AabbFillRegion
  | CircleFillRegion
  | PolygonFillRegion
  | ScalarMaskFillRegion;

export interface RectFillRegion {
  readonly kind: 'rect';
  readonly rect: Rect;
}

export interface AabbFillRegion {
  readonly kind: 'aabb';
  readonly bounds: AABB;
}

export interface CircleFillRegion {
  readonly kind: 'circle';
  readonly circle: Circle;
}

export interface PolygonFillRegion {
  readonly kind: 'polygon';
  readonly polygon: Polygon;
}

export interface ScalarMaskFillRegion {
  readonly kind: 'scalarMask';
  readonly bounds: AABB;
  readonly field: ScalarField;
  readonly threshold?: number;
}

export type FillDensitySource =
  | { readonly type: 'constant'; readonly value: number }
  | {
      readonly type: 'scalarField';
      readonly field: ScalarField;
      readonly min?: number;
      readonly max?: number;
      readonly invert?: boolean;
    };

export interface FillVectorSample {
  readonly angle: number;
  readonly speed: number;
}

export interface FillVectorSampler {
  sample(x: number, y: number): FillVectorSample;
}

export type FillOrientationSource =
  | { readonly type: 'angle'; readonly angle: number }
  | {
      readonly type: 'scalarGradient';
      readonly field: ScalarField;
      readonly rotate?: number;
      readonly epsilon?: number;
    }
  | { readonly type: 'vectorField'; readonly sampler: FillVectorSampler; readonly rotate?: number };

export interface FillPolyline {
  readonly points: Polyline;
  readonly role?: string;
  readonly t?: number;
  readonly width?: number;
}

export interface FillPoint {
  readonly point: Vec2;
  readonly weight?: number;
  readonly radius?: number;
  readonly role?: string;
}

export interface FillTilePlacement {
  readonly point: Vec2;
  readonly angle: number;
  readonly scale: number;
  readonly role?: string;
}

export interface FillStats {
  readonly generated: number;
  readonly accepted: number;
  readonly rejected: number;
  readonly clipped: number;
  readonly fragments: number;
}

export interface FillResult {
  readonly lines: readonly FillPolyline[];
  readonly points: readonly FillPoint[];
  readonly marks: readonly MaterialMark[];
  readonly tiles: readonly FillTilePlacement[];
  readonly stats: FillStats;
}

export interface FillBoundsOptions {
  readonly region: FillRegion;
  readonly inset?: number;
}

export interface FillClippingOptions {
  readonly minSegmentLength?: number;
  readonly minSegmentLengthFraction?: number;
  readonly shortenBy?: number;
  readonly includeBoundary?: boolean;
}

export interface FillJitterOptions {
  readonly positionJitter?: number;
  readonly angleJitter?: number;
  readonly lengthJitter?: number;
  readonly dropout?: number;
}

export interface HatchFillOptions extends FillBoundsOptions, FillClippingOptions, FillJitterOptions {
  readonly angle: number;
  readonly spacing: number;
  readonly phase?: number;
  readonly continuous?: boolean;
  readonly hatchScope?: number;
  readonly spacingGradient?: number;
  readonly density?: FillDensitySource;
  readonly minSpacing?: number;
  readonly maxSpacing?: number;
  readonly maxLines?: number;
}

export interface CrossHatchPass {
  readonly angle: number;
  readonly spacing: number;
  readonly phase?: number;
  readonly continuous?: boolean;
  readonly hatchScope?: number;
  readonly spacingGradient?: number;
  readonly densityThreshold?: number;
  readonly role?: string;
}

export interface CrossHatchFillOptions extends FillBoundsOptions, FillClippingOptions, FillJitterOptions {
  readonly passes: readonly CrossHatchPass[];
  readonly density?: FillDensitySource;
}

export type StippleMethod =
  | 'weightedRejection'
  | 'poisson'
  | 'variablePoisson'
  | 'bestCandidate'
  | 'r2'
  | 'jitteredR2';

export const STIPPLE_METHODS = [
  'weightedRejection',
  'poisson',
  'variablePoisson',
  'bestCandidate',
  'r2',
  'jitteredR2',
] as const satisfies readonly StippleMethod[];

export interface StippleFillOptions extends FillBoundsOptions {
  readonly method: StippleMethod;
  readonly count: number;
  readonly density?: FillDensitySource;
  readonly radius?: number | readonly [min: number, max: number];
  readonly minSpacing?: number;
  readonly maxSpacing?: number;
  readonly maxAttempts?: number;
}

export interface StripeFillOptions extends FillBoundsOptions, FillClippingOptions, FillJitterOptions {
  readonly angle: number;
  readonly stripeWidth: number;
  readonly gapWidth: number;
  readonly phase?: number;
  readonly roleStrategy?: 'alternating' | 'index' | 'single';
}

export type TileLattice = 'grid' | 'hex' | 'r2' | 'phyllotaxis';

export const TILE_LATTICES = [
  'grid',
  'hex',
  'r2',
  'phyllotaxis',
] as const satisfies readonly TileLattice[];

export interface TileFillOptions extends FillBoundsOptions, FillJitterOptions {
  readonly lattice: TileLattice;
  readonly spacing: number;
  readonly density?: FillDensitySource;
  readonly orientation?: FillOrientationSource;
  readonly scale?: number | readonly [min: number, max: number];
  readonly maxTiles?: number;
}

export interface ContourFillOptions extends FillBoundsOptions, FillClippingOptions {
  readonly field: ScalarField;
  readonly levels: readonly number[];
  readonly cellSize: number;
  readonly spacing?: number;
}

export type FlowHatchSeedMethod = 'random' | 'grid' | 'jitteredGrid';

export interface FlowHatchFillOptions extends FillBoundsOptions, FillClippingOptions {
  readonly sampler: FillVectorSampler;
  readonly seedMethod?: FlowHatchSeedMethod;
  readonly count: number;
  readonly stepSize: number;
  readonly maxLength: number;
  readonly density?: FillDensitySource;
  readonly minLength?: number;
}

export type MaterialMarkFillKind =
  | 'speckle'
  | 'microdot'
  | 'sparkle'
  | 'scratch'
  | 'streak'
  | 'ring'
  | 'particleTrail';

export const MATERIAL_MARK_FILL_KINDS = [
  'speckle',
  'microdot',
  'sparkle',
  'scratch',
  'streak',
  'ring',
  'particleTrail',
] as const satisfies readonly MaterialMarkFillKind[];

export interface MaterialMarkFillOptions extends FillBoundsOptions {
  readonly kind: MaterialMarkFillKind;
  readonly count: number;
  readonly density?: FillDensitySource;
  readonly radius?: readonly [min: number, max: number];
  readonly opacity?: readonly [min: number, max: number];
}

export type FillPatternKind =
  | 'hatch'
  | 'crossHatch'
  | 'stipple'
  | 'stripe'
  | 'tile'
  | 'contour'
  | 'flowHatch'
  | 'materialMarks';

export const FILL_PATTERN_KINDS = [
  'hatch',
  'crossHatch',
  'stipple',
  'stripe',
  'tile',
  'contour',
  'flowHatch',
  'materialMarks',
] as const satisfies readonly FillPatternKind[];

export interface FillPatternConfig<TOptions = unknown> {
  readonly kind: FillPatternKind;
  readonly options: TOptions;
}

export interface FillLayerRecipe {
  readonly id: string;
  readonly pattern: FillPatternConfig;
  readonly opacity?: number;
  readonly role?: string;
}
