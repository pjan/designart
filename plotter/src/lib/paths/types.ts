import type { AABB, Vec2 } from '$lib/geometry';
import type { RandomStream } from '$lib/random';

export type PathPoint = Vec2;
export type Polyline = readonly PathPoint[];

export interface SamplingOptions {
  readonly closed?: boolean;
}

export interface PathSegment {
  readonly startIndex: number;
  readonly endIndex: number;
  readonly length: number;
}

export interface ArcLengthTable {
  readonly points: Polyline;
  readonly cumulative: readonly number[];
  readonly totalLength: number;
  readonly segmentLengths: readonly number[];
}

export interface PathSample {
  readonly point: PathPoint;
  readonly distance: number;
  readonly t: number;
  readonly segmentIndex: number;
  readonly segmentT: number;
}

export interface PathFrame extends PathSample {
  readonly tangent: Vec2;
  readonly normal: Vec2;
  readonly curvature: number;
}

export interface PathRange {
  readonly startDistance: number;
  readonly endDistance: number;
}

export interface NormalizedPathRange {
  readonly startT: number;
  readonly endT: number;
}

export interface PathChunk {
  readonly range: PathRange;
  readonly startIndex: number;
  readonly endIndex: number;
  readonly length: number;
  readonly bounds: AABB;
}

export interface ResampleBySpacingOptions extends SamplingOptions {
  readonly spacing: number;
  readonly includeStart?: boolean;
  readonly includeEnd?: boolean;
  readonly carryRemainder?: boolean;
}

export interface ResampleByCountOptions extends SamplingOptions {
  readonly count: number;
  readonly includeEndpoints?: boolean;
}

export interface SmoothOptions {
  readonly iterations?: number;
  readonly trimSharpEnds?: boolean;
  readonly trimThresholdRadians?: number;
  readonly kernel?: 'fidenza9' | 'chaikin' | 'laplacian' | 'gaussian';
  readonly gaussianSigma?: number;
}

export interface FrameOptions extends SamplingOptions {
  readonly miterLimitDot?: number;
  readonly fallbackTangent?: Vec2;
}

export interface StampOptions extends FrameOptions {
  readonly spacing: number;
  readonly includeStart?: boolean;
  readonly includeEnd?: boolean;
  readonly phase?: number;
}

export interface DashPattern {
  readonly on: number;
  readonly off: number;
  readonly phase?: number;
}

export interface OffsetOptions extends FrameOptions {
  readonly distance: number;
  readonly side?: 'left' | 'right';
  readonly joinType?: 'miter' | 'bevel' | 'round';
}

export interface SimplifyOptions {
  readonly algorithm?: 'rdp' | 'visvalingam';
  readonly tolerance: number;
}

export interface PathDistanceOptions extends SamplingOptions {
  readonly resampleCount?: number;
}

export function clonePoint(point: Vec2): Vec2 {
  return { x: point.x, y: point.y };
}

export function clamp01(value: number): number {
  if (!Number.isFinite(value)) return value < 0 ? 0 : 1;
  return Math.max(0, Math.min(1, value));
}

export function assertPositiveFinite(value: number, name: string): void {
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`${name} must be a positive finite number`);
  }
}

export function assertNonNegativeFinite(value: number, name: string): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new Error(`${name} must be a non-negative finite number`);
  }
}

export function dist(a: Vec2, b: Vec2): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

export function lerpPoint(a: Vec2, b: Vec2, t: number): Vec2 {
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
  };
}

export function normalize(vec: Vec2, fallback: Vec2 = { x: 1, y: 0 }): Vec2 {
  const len = Math.hypot(vec.x, vec.y);
  if (len <= 1e-12) return clonePoint(fallback);
  return { x: vec.x / len, y: vec.y / len };
}

export function leftNormal(tangent: Vec2): Vec2 {
  return { x: -tangent.y, y: tangent.x };
}

export type PathDuplicatePointPolicy = 'keep' | 'drop';
// CatmullRom alpha values: 0 = uniform, 0.5 = centripetal (default), 1 = chordal
export type PathMergeDirection = 'preserve' | 'allowReverse';

export interface BezierPathOptions {
  readonly resolution?: number;
  readonly adaptiveTolerance?: number;
  readonly duplicatePointPolicy?: PathDuplicatePointPolicy;
}

export interface CatmullRomSplineOptions {
  readonly resolution?: number;
  readonly closed?: boolean;
  readonly alpha?: number; // 0 = uniform, 0.5 = centripetal (default), 1 = chordal
  readonly duplicatePointPolicy?: PathDuplicatePointPolicy;
}

export interface CubicSplineOptions {
  readonly resolution?: number;
  readonly closed?: boolean;
  readonly duplicatePointPolicy?: PathDuplicatePointPolicy;
}

export interface BSplinePathOptions {
  readonly degree?: 2 | 3;
  readonly resolution?: number;
  readonly closed?: boolean;
  readonly duplicatePointPolicy?: PathDuplicatePointPolicy;
}

export interface RandomSplineSampleOptions extends BSplinePathOptions {
  readonly count: number;
  readonly ordered?: boolean;
  readonly rng: RandomStream;
}

export interface ParametricPathOptions {
  readonly tMin: number;
  readonly tMax: number;
  readonly resolution: number;
  readonly includeStart?: boolean;
  readonly includeEnd?: boolean;
}

export interface SpiralPathOptions {
  readonly center: Vec2;
  readonly thetaStart?: number;
  readonly thetaEnd: number;
  readonly resolution: number;
}

export interface ArchimedeanSpiralOptions extends SpiralPathOptions {
  readonly spacing: number;
  readonly radiusStart?: number;
}

export interface LogarithmicSpiralOptions extends SpiralPathOptions {
  readonly a: number;
  readonly b: number;
}

export interface FermatSpiralOptions extends SpiralPathOptions {
  readonly a: number;
}

export interface SuperformulaOptions {
  readonly center: Vec2;
  readonly scale?: number;
  readonly m: number;
  readonly n1: number;
  readonly n2: number;
  readonly n3: number;
  readonly a?: number;
  readonly b?: number;
  readonly resolution: number;
}

export interface LissajousOptions {
  readonly center: Vec2;
  readonly amplitudeX: number;
  readonly amplitudeY: number;
  readonly freqX: number;
  readonly freqY: number;
  readonly phase?: number;
  readonly resolution: number;
  readonly tMin?: number;
  readonly tMax?: number;
}

export interface MergePolylinesOptions {
  readonly threshold: number;
  readonly direction?: PathMergeDirection;
  readonly closed?: boolean;
  readonly maxPasses?: number;
}

export interface PolylineSegmentRef {
  readonly start: Vec2;
  readonly end: Vec2;
  readonly startIndex: number;
  readonly endIndex: number;
  readonly length: number;
}

export interface ClosePathOptions {
  readonly epsilon?: number;
  readonly duplicateEndpoint?: boolean;
}

export interface SubdivideOptions {
  readonly iterations?: number;
}
