import type { Rect, Vec2 } from '$lib/geometry';
import type { RandomStream } from '$lib/random';

export type GridFrameMode = 'fitByCellSize' | 'stretchToCellCount';

export interface GridCoord {
  readonly col: number;
  readonly row: number;
}

export interface GridRect {
  readonly col: number;
  readonly row: number;
  readonly columns: number;
  readonly rows: number;
  readonly id?: string;
  readonly role?: string;
}

export interface LayoutRect extends Rect {
  readonly id?: string;
  readonly role?: string;
  readonly source?: GridRect;
}

export interface LayoutSegment {
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
  readonly axis: 'horizontal' | 'vertical';
  readonly kind?: 'boundary' | 'interior' | 'extended';
  readonly role?: string;
}

export interface GridFrame {
  readonly columns: number;
  readonly rows: number;
  readonly originCol: number;
  readonly originRow: number;
  readonly bounds: Rect;
  readonly marginX: number;
  readonly marginY: number;
  readonly cellWidth: number;
  readonly cellHeight: number;
  readonly mode: GridFrameMode;
}

export interface GridFrameOptions {
  readonly bounds: Rect;
  readonly columns?: number;
  readonly rows?: number;
  readonly originCol?: number;
  readonly originRow?: number;
  readonly cellSize?: number;
  readonly mode?: GridFrameMode;
  readonly alignX?: 'start' | 'center' | 'end';
  readonly alignY?: 'start' | 'center' | 'end';
}

export type GridDirection4 = 'up' | 'down' | 'left' | 'right';
export type GridNeighborMode = '4' | '8';
export type GridDirection8 =
  | GridDirection4
  | 'upLeft'
  | 'upRight'
  | 'downLeft'
  | 'downRight';

export type GridOccupancyValue = 0 | 1;
export type GridComponentValue =
  | GridOccupancyValue
  | ((value: GridOccupancyValue, coord: GridCoord, index: number) => boolean);
export type GridWalkTermination = 'steps' | 'blocked' | 'bounds' | 'maxAttempts' | 'antiReversal';
export type GridWalkRejectionReason = 'antiReversal' | 'blocked' | 'bounds' | 'zeroLength';
export type GridSegmentMarkMode = 'centerline' | 'rectStroke';
export type GridRegionPolygonMode = 'cellRects' | 'outline';
export type GridRegionLoopWinding = 'clockwise' | 'counterClockwise';

export interface GridOccupancy {
  readonly columns: number;
  readonly rows: number;
  readonly originCol: number;
  readonly originRow: number;
  readonly values: Uint8Array;
}

export interface GridComponent {
  readonly id: number;
  readonly value: GridOccupancyValue | 'mixed';
  readonly cells: readonly GridCoord[];
  readonly bounds?: GridRect;
  readonly centroid: GridCoord;
  readonly area: number;
  readonly included: boolean;
}

export interface ComponentRef {
  readonly resultIndex: number;
  readonly id: number;
  readonly value: GridOccupancyValue | 'mixed';
}

export interface ComponentAdjacencyEdge {
  readonly a: ComponentRef;
  readonly b: ComponentRef;
}

export interface ComponentAdjacencyGraph {
  readonly nodes: readonly ComponentRef[];
  readonly edges: readonly ComponentAdjacencyEdge[];
  readonly componentCount: number;
}

export interface GridDistanceMap {
  readonly values: Int32Array;
  readonly columns: number;
  readonly rows: number;
  readonly originCol: number;
  readonly originRow: number;
  readonly maxDistance: number;
}

export interface GridDistanceMapOptions {
  readonly sourceValue?: GridComponentValue;
  readonly passableValue?: GridComponentValue;
  readonly mode?: GridNeighborMode;
  readonly maxDistance?: number;
}

export interface ConnectedComponentsOptions {
  readonly value?: GridComponentValue;
  readonly mode?: GridNeighborMode;
  readonly minArea?: number;
  readonly includeBounds?: boolean;
}

export interface ConnectedComponentsResult {
  readonly labels: Int32Array;
  readonly components: readonly GridComponent[];
  readonly componentCount: number;
  readonly columns: number;
  readonly rows: number;
  readonly originCol: number;
  readonly originRow: number;
  readonly includedComponentIds: readonly number[];
}

export interface RandomOrthogonalWalkOptions {
  readonly occupancy: GridOccupancy;
  readonly start: GridCoord;
  readonly steps: number;
  readonly maxAttempts?: number;
  readonly stepLength?: number;
  readonly paddingCells?: number;
  readonly antiReversalWindow?: number;
  readonly clampToBounds?: boolean;
  readonly avoidOccupied?: boolean;
  readonly stopOnBlocked?: boolean;
  readonly stopOnBounds?: boolean;
  readonly markVisited?: boolean;
}

export interface GridWalkSegment {
  readonly from: GridCoord;
  readonly to: GridCoord;
  readonly direction: GridDirection4;
}

export interface GridWalkStep {
  readonly from: GridCoord;
  readonly to: GridCoord;
  readonly direction: GridDirection4;
  readonly accepted: boolean;
  readonly rejectedBy?: GridWalkRejectionReason;
}

export interface GridWalkResult {
  readonly segments: readonly GridWalkSegment[];
  readonly steps: readonly GridWalkStep[];
  readonly visitedCells: readonly GridCoord[];
  readonly occupancy: GridOccupancy;
  readonly start: GridCoord;
  readonly end: GridCoord;
  readonly attempts: number;
  readonly accepted: number;
  readonly rejected: number;
  readonly terminatedBy: GridWalkTermination;
}

export interface MarkSegmentsOccupiedOptions {
  readonly value?: GridOccupancyValue;
  readonly mode?: GridSegmentMarkMode;
  readonly strokeRadiusCells?: number;
  readonly includeEndpoints?: boolean;
}

export interface GridRegionLoop {
  readonly points: readonly GridCoord[];
  readonly signedArea: number;
  readonly winding: GridRegionLoopWinding;
  readonly depth: number;
}

export interface GridRegionPolygon {
  readonly outer: GridRegionLoop;
  readonly holes: readonly GridRegionLoop[];
  readonly bounds: GridRect;
}

export interface CanvasRegionLoop {
  readonly points: readonly Vec2[];
  readonly signedArea: number;
  readonly winding: GridRegionLoopWinding;
  readonly depth: number;
}

export interface CanvasRegionPolygon {
  readonly outer: CanvasRegionLoop;
  readonly holes: readonly CanvasRegionLoop[];
  readonly bounds: Rect;
}

export interface OccupancyStats {
  readonly occupied: number;
  readonly empty: number;
  readonly total: number;
  readonly coverage: number;
}

export interface OccupancySnapshot {
  readonly occupancy: GridOccupancy;
  readonly stats: OccupancyStats;
  readonly emptyCells: readonly GridCoord[];
  readonly occupiedCells: readonly GridCoord[];
}

export interface FrontierCell {
  readonly coord: GridCoord;
  readonly from: GridCoord;
  readonly direction: GridDirection8;
}

export interface FrontierOptions {
  readonly mode?: GridNeighborMode;
  readonly includeOutside?: boolean;
  readonly boundsPadding?: number;
}

export type RectAdjacencyKind = 'edge' | 'corner' | 'overlap';

export interface RectAdjacency {
  readonly a: string;
  readonly b: string;
  readonly kind: RectAdjacencyKind;
  readonly direction?: GridDirection8;
  readonly sharedLength?: number;
}

export interface RectAdjacencyGraph {
  readonly nodes: readonly string[];
  readonly edges: readonly RectAdjacency[];
}

export type SplitOrientation = 'horizontal' | 'vertical';

export interface RectSplit {
  readonly orientation: SplitOrientation;
  readonly parts: readonly GridRect[];
}

export interface SubdivisionNode {
  readonly id: string;
  readonly rect: GridRect;
  readonly depth: number;
  readonly children: readonly SubdivisionNode[];
}

export interface RecursiveSubdivisionOptions {
  readonly maxDepth: number;
  readonly minColumns?: number;
  readonly minRows?: number;
  readonly splitPolicy?: 'longestSide' | 'shortestSide' | 'alternating' | 'random';
  readonly ratio?: number | readonly [min: number, max: number];
}

export interface RectRun {
  readonly indices: readonly number[];
  readonly bounds: GridRect;
}

export interface EndcapResult {
  readonly rects: readonly GridRect[];
  readonly endcapIndices: readonly number[];
}

export type RectPlacementMode =
  | 'scan'
  | 'shuffledScan'
  | 'random'
  | 'bestCandidate'
  | 'skyline';

export interface RectSizeChoice {
  readonly columns: number;
  readonly rows: number;
  readonly weight?: number;
}

export interface RectPlacementOptions {
  readonly occupancy: GridOccupancy;
  readonly sizes: readonly RectSizeChoice[];
  readonly count?: number;
  readonly maxAttempts?: number;
  readonly mode?: RectPlacementMode;
  readonly allowTouching?: boolean;
  readonly requireAspect?: 'any' | 'square' | 'double' | 'half' | readonly number[];
}

export interface RectPlacementResult {
  readonly rects: readonly GridRect[];
  readonly occupancy: GridOccupancy;
  readonly attempts: number;
  readonly accepted: number;
  readonly rejected: number;
  readonly terminatedBy: 'count' | 'maxAttempts' | 'noSpace';
}

export interface LayoutRuntime {
  readonly rng: RandomStream;
}

export interface OutlineOptions {
  readonly mergeCollinear?: boolean;
  readonly includeInteriorEdges?: boolean;
  readonly extendFullSpanBy?: number;
}

export interface LayoutRecipe {
  readonly kind: string;
  readonly frame?: GridFrameOptions;
  readonly placement?: Omit<RectPlacementOptions, 'occupancy'>;
}

export type LayoutSceneMode =
  | 'frame'
  | 'subdivision'
  | 'strip'
  | 'occupancy'
  | 'frontier'
  | 'adjacency'
  | 'placement'
  | 'outlines'
  | 'walk'
  | 'components'
  | 'distance'
  | 'regions';
