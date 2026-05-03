import type { AABB, Vec2 } from '$lib/geometry';
import type { PathFrame, Polyline } from '$lib/paths';
import type { SegmentRange } from './segment-ranges.ts';

// Re-export so consumers only need $lib/ribbons
export type { SegmentRange };

// ─── Core geometry types ──────────────────────────────────────────────────────

export type RibbonSpine = Polyline;

export type RibbonSide = 'left' | 'right';

export interface RibbonEdgePoint extends Vec2 {
  readonly spineIndex: number;
  readonly t: number;
  readonly side: RibbonSide;
  readonly width: number;
}

export interface RibbonEdges {
  readonly leftEdge: readonly RibbonEdgePoint[];
  readonly rightEdge: readonly RibbonEdgePoint[];
}

export interface RibbonPolygon {
  readonly points: readonly Vec2[];
  readonly leftEdge: readonly RibbonEdgePoint[];
  readonly rightEdge: readonly RibbonEdgePoint[];
  readonly bounds: AABB;
}

export interface RibbonGeometry extends RibbonPolygon {
  readonly spine: RibbonSpine;
  readonly frames: readonly PathFrame[];
  readonly widths: readonly RibbonWidthSample[];
  readonly capStart?: readonly Vec2[];
  readonly capEnd?: readonly Vec2[];
}

// ─── Width profiles ───────────────────────────────────────────────────────────

export interface RibbonWidthSample {
  readonly t: number;
  readonly distance: number;
  readonly width: number;
  readonly opacity?: number;
}

/** Reuse the same profile shape for any scalar ribbon channel (width, opacity, etc.) */
export type RibbonScalarProfile = RibbonWidthProfile;

export type TaperCurve =
  | 'linear'
  | 'smoothstep'
  | 'smootherstep'
  | 'sine'
  | 'exponential'
  | 'gaussian';

export type RibbonWidthProfile =
  | { readonly type: 'constant'; readonly width: number }
  | {
      readonly type: 'trapezoid';
      readonly maxWidth: number;
      readonly startWidth?: number;
      readonly endWidth?: number;
      readonly plateauStartT: number;
      readonly plateauEndT: number;
      readonly curve?: TaperCurve;
    }
  | {
      readonly type: 'triangle';
      readonly maxWidth: number;
      readonly peakT?: number;
      readonly startWidth?: number;
      readonly endWidth?: number;
      readonly curve?: TaperCurve;
    }
  | {
      readonly type: 'samples';
      readonly samples: readonly { readonly t: number; readonly width: number }[];
      readonly interpolation?: 'linear' | 'step' | 'smoothstep';
    }
  | {
      readonly type: 'modulated';
      readonly base: RibbonWidthProfile;
      readonly modulation: RibbonWidthModulation;
    };

export type RibbonWidthModulation =
  | {
      readonly type: 'sine';
      readonly amplitude: number;
      readonly wavelength: number;
      readonly phase?: number;
      readonly fadeInT?: number;
      readonly fadeOutT?: number;
    }
  | {
      readonly type: 'callback';
      readonly amount: number;
      readonly fn: (sample: RibbonWidthSample) => number;
    }
  | {
      /** Width = max(minWidth, maxWidth * |sin(strokeAngle - nibAngle)|).
       *  When evaluated without a tangent (e.g. widthAtT), returns maxWidth as fallback. */
      readonly type: 'calligraphic';
      readonly nibAngle: number;
      readonly maxWidth: number;
      readonly minWidth?: number;
    };

// ─── Caps and joins ───────────────────────────────────────────────────────────

export type RibbonCapType = 'butt' | 'square' | 'round' | 'taper';
export type RibbonJoinType = 'miter' | 'bevel' | 'round';

export interface RibbonCapOptions {
  readonly start?: RibbonCapType;
  readonly end?: RibbonCapType;
  readonly roundSegments?: number;
}

export interface RibbonJoinOptions {
  readonly type?: RibbonJoinType;
  readonly miterLimit?: number;
  readonly roundSegments?: number;
}

// ─── Construction options ─────────────────────────────────────────────────────

export interface RibbonEdgeDisplacement {
  readonly fn: (sample: {
    readonly point: Vec2;
    readonly normal: Vec2;
    readonly tangent: Vec2;
    readonly index: number;
    readonly t: number;
    readonly side: RibbonSide;
    readonly width: number;
  }) => number;
}

export interface RibbonBuildOptions {
  readonly width: RibbonWidthProfile;
  readonly opacityProfile?: RibbonScalarProfile;
  readonly closed?: boolean;
  readonly caps?: RibbonCapOptions;
  readonly joins?: RibbonJoinOptions;
  readonly minWidth?: number;
  readonly edgeDisplacement?: RibbonEdgeDisplacement;
}

// ─── Chunks ───────────────────────────────────────────────────────────────────

export interface RibbonChunkAdjacency {
  readonly leftNeighborDistance: number | null;
  readonly rightNeighborDistance: number | null;
}

export interface RibbonChunk {
  readonly chunkId: string;
  readonly range: SegmentRange;
  readonly spine: RibbonSpine;
  readonly geometry: RibbonPolygon;
  readonly bounds: AABB;
  readonly centroid: Vec2;
  readonly tangentStart: Vec2;
  readonly tangentEnd: Vec2;
  readonly meanTangent: Vec2;
  readonly length: number;
  /** True once deriveRibbonChunkAdjacency has been called. Distinguishes "not computed" from "computed with no neighbor". */
  readonly adjacencyComputed: boolean;
  readonly adjacency?: RibbonChunkAdjacency;
}

// ─── Dots ─────────────────────────────────────────────────────────────────────

export interface RibbonDot {
  readonly point: Vec2;
  readonly t: number;
  readonly radius: number;
  readonly chunkIndex: number;
  readonly tangent: Vec2;
  readonly normal: Vec2;
}

export interface RibbonDotOptions {
  readonly spacing: number;
  readonly radius?: number;
  /** When provided, dot radius = local ribbon width * radiusFromWidth. Ignored when radius is set. */
  readonly radiusFromWidth?: number;
  readonly phase?: number;
}

// ─── Triangulation ────────────────────────────────────────────────────────────

export interface RibbonVertex {
  readonly position: Vec2;
  /** u=0 right/bottom edge, u=1 left/top edge; v=0 start, v=1 end */
  readonly uv: readonly [u: number, v: number];
  readonly tangent: Vec2;
  readonly normal: Vec2;
  readonly side: RibbonSide | 'center';
  readonly width: number;
  readonly opacity?: number;
  readonly t: number;
  /** = (u - 0.5) * 2; range [-1, 1]. SDF-ready for GPU antialiasing: abs(lateralD) → edge distance. */
  readonly lateralD: number;
}

export interface RibbonMesh {
  readonly vertices: readonly RibbonVertex[];
  readonly indices: readonly number[];
  readonly bounds: AABB;
}

export interface RibbonTriangulationOptions {
  /** When true, v resets to [0,1] per chunk instead of continuing from the ribbon total arc length. */
  readonly chunkLocalV?: boolean;
}

// ─── Bounds / safe bounds ─────────────────────────────────────────────────────

export interface RibbonSafeInsetOptions {
  readonly borderWidth: number;
  readonly marginInset: number;
  readonly edgeBleed: number;
  readonly stepLength: number;
  readonly width: number;
}

export interface RibbonSafeBoundsOptions extends RibbonSafeInsetOptions {
  readonly canvasWidth: number;
  readonly canvasHeight: number;
}

// ─── Spatial index ────────────────────────────────────────────────────────────

export interface RibbonSpatialIndex {
  insert(chunk: RibbonChunk): void;
  isTooClose(point: Vec2, halfWidth: number, minSpacing: number): boolean;
}
