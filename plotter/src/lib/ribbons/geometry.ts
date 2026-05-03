/* eslint-disable @typescript-eslint/no-non-null-assertion --
   Array accesses are bounds-checked by length guards and loop conditions. */
import { aabbForPolygon } from '$lib/geometry';
import type { Vec2 } from '$lib/geometry';
import {
  buildArcLengthTable,
  computeNormals,
  computeTangents,
  simplifyPolyline,
} from '$lib/paths';
import type { PathFrame } from '$lib/paths';
import { sampleRibbonWidths } from './width-profiles.ts';
import type {
  RibbonBuildOptions,
  RibbonEdgePoint,
  RibbonEdges,
  RibbonGeometry,
  RibbonPolygon,
  RibbonSpine,
  RibbonWidthSample,
} from './types.ts';

// ─── buildRibbonEdges ─────────────────────────────────────────────────────────

export function buildRibbonEdges(
  spine: RibbonSpine,
  options: RibbonBuildOptions,
): RibbonEdges {
  if (spine.length < 2) {
    return { leftEdge: [], rightEdge: [] };
  }

  const { width: widthProfile, opacityProfile, minWidth, edgeDisplacement } = options;
  const widthSamples = sampleRibbonWidths(spine, widthProfile, opacityProfile);
  const tangents = computeTangents(spine as Vec2[]);
  const normals  = computeNormals(spine as Vec2[]);
  const table    = buildArcLengthTable(spine as Vec2[]);
  const total    = table.totalLength;

  const leftEdge:  RibbonEdgePoint[] = [];
  const rightEdge: RibbonEdgePoint[] = [];

  for (let i = 0; i < spine.length; i++) {
    const pt      = spine[i]!;
    const ws      = widthSamples[i]!;
    const normal  = normals[i]!;
    const tangent = tangents[i]!;
    const t       = total > 0 ? (table.cumulative[i] ?? 0) / total : 0;

    const effectiveWidth = minWidth !== undefined ? Math.max(minWidth, ws.width) : ws.width;
    const halfW = Math.max(0, effectiveWidth) * 0.5;

    // Apply displacement if provided
    let dispLeft  = 0;
    let dispRight = 0;
    if (edgeDisplacement) {
      const baseWidth = ws.width;
      dispLeft = edgeDisplacement.fn({
        point: pt as Vec2,
        normal,
        tangent,
        index: i,
        t,
        side: 'left',
        width: baseWidth,
      });
      dispRight = edgeDisplacement.fn({
        point: pt as Vec2,
        normal,
        tangent,
        index: i,
        t,
        side: 'right',
        width: baseWidth,
      });
    }

    const lx = pt.x + normal.x * (halfW + dispLeft);
    const ly = pt.y + normal.y * (halfW + dispLeft);
    const rx = pt.x - normal.x * (halfW + dispRight);
    const ry = pt.y - normal.y * (halfW + dispRight);

    leftEdge.push({
      x: lx, y: ly,
      spineIndex: i,
      t,
      side: 'left',
      width: effectiveWidth,
    });
    rightEdge.push({
      x: rx, y: ry,
      spineIndex: i,
      t,
      side: 'right',
      width: effectiveWidth,
    });
  }

  return { leftEdge, rightEdge };
}

// ─── buildRibbonPolygon ───────────────────────────────────────────────────────

export function buildRibbonPolygon(
  spine: RibbonSpine,
  options: RibbonBuildOptions,
): RibbonPolygon {
  if (spine.length < 2) {
    return {
      points: [],
      leftEdge: [],
      rightEdge: [],
      bounds: { minX: 0, minY: 0, maxX: 0, maxY: 0 },
    };
  }

  const { leftEdge, rightEdge } = buildRibbonEdges(spine, options);

  // Polygon: left edge forward, right edge reversed
  const points: Vec2[] = [
    ...leftEdge,
    ...[...rightEdge].reverse(),
  ];

  const bounds = aabbForPolygon({
    type: 'polygon',
    points: points.map(p => ({ x: p.x, y: p.y })),
  });

  return { points, leftEdge, rightEdge, bounds };
}

// ─── buildRibbonGeometry ──────────────────────────────────────────────────────

export function buildRibbonGeometry(
  spine: RibbonSpine,
  options: RibbonBuildOptions,
): RibbonGeometry {
  if (spine.length < 2) {
    return {
      spine,
      frames: [],
      widths: [],
      points: [],
      leftEdge: [],
      rightEdge: [],
      bounds: { minX: 0, minY: 0, maxX: 0, maxY: 0 },
    };
  }

  const polygon = buildRibbonPolygon(spine, options);
  const widths  = sampleRibbonWidths(spine, options.width, options.opacityProfile);
  const frames  = _buildFrames(spine);

  return {
    spine,
    frames,
    widths,
    ...polygon,
  };
}

// ─── buildRibbonGeometryFromEdges ─────────────────────────────────────────────

/**
 * Build ribbon geometry from two explicitly supplied edge polylines.
 * The spine is reconstructed as the arc-length-matched midpoint.
 * Both edges must have the same number of points.
 */
export function buildRibbonGeometryFromEdges(
  leftEdge: readonly { x: number; y: number }[],
  rightEdge: readonly { x: number; y: number }[],
): RibbonGeometry {
  if (leftEdge.length !== rightEdge.length) {
    throw new Error(
      `buildRibbonGeometryFromEdges: left (${leftEdge.length}) and right (${rightEdge.length}) edges must have equal point counts. Use resampleByCount from $lib/paths first.`,
    );
  }

  const n = leftEdge.length;
  if (n === 0) {
    return {
      spine: [],
      frames: [],
      widths: [],
      points: [],
      leftEdge: [],
      rightEdge: [],
      bounds: { minX: 0, minY: 0, maxX: 0, maxY: 0 },
    };
  }

  // Reconstruct spine as midpoint
  const spine: Vec2[] = Array.from({ length: n }, (_, i) => ({
    x: (leftEdge[i]!.x + rightEdge[i]!.x) * 0.5,
    y: (leftEdge[i]!.y + rightEdge[i]!.y) * 0.5,
  }));

  // Compute t values from spine arc length
  const table = buildArcLengthTable(spine);
  const total = table.totalLength;

  // Wrap supplied edges as RibbonEdgePoint[]
  const leftEdgePoints = leftEdge.map((pt, i) => {
    const t = total > 0 ? (table.cumulative[i] ?? 0) / total : 0;
    const dx = pt.x - spine[i]!.x;
    const dy = pt.y - spine[i]!.y;
    const width = 2 * Math.sqrt(dx * dx + dy * dy);
    return { x: pt.x, y: pt.y, spineIndex: i, t, side: 'left' as const, width };
  });
  const rightEdgePoints = rightEdge.map((pt, i) => {
    const t = total > 0 ? (table.cumulative[i] ?? 0) / total : 0;
    const dx = pt.x - spine[i]!.x;
    const dy = pt.y - spine[i]!.y;
    const width = 2 * Math.sqrt(dx * dx + dy * dy);
    return { x: pt.x, y: pt.y, spineIndex: i, t, side: 'right' as const, width };
  });

  // Polygon assembly
  const points: Vec2[] = [
    ...leftEdgePoints,
    ...[...rightEdgePoints].reverse(),
  ];
  const bounds = aabbForPolygon({ type: 'polygon', points });

  // Width samples from half-widths
  const widths: RibbonWidthSample[] = spine.map((_, i) => ({
    t: total > 0 ? (table.cumulative[i] ?? 0) / total : 0,
    distance: table.cumulative[i] ?? 0,
    width: leftEdgePoints[i]!.width,
  }));

  // Build frames from the reconstructed spine
  const frames = _buildFrames(spine);

  return {
    spine,
    frames,
    widths,
    points,
    leftEdge: leftEdgePoints,
    rightEdge: rightEdgePoints,
    bounds,
  };
}

// ─── simplifyRibbon ───────────────────────────────────────────────────────────

export function simplifyRibbon(
  geometry: RibbonGeometry,
  options: { readonly tolerance: number; readonly algorithm?: 'rdp' | 'visvalingam' },
): RibbonGeometry {
  const simplified = simplifyPolyline(geometry.spine as Vec2[], {
    tolerance: options.tolerance,
    algorithm: options.algorithm ?? 'rdp',
  });

  if (simplified.length < 2) {
    return geometry;
  }

  const opacitySamples = geometry.widths
    .filter(w => w.opacity !== undefined)
    .map(w => ({ t: w.t, width: w.opacity ?? 1 }));

  const buildOptions = {
    width: {
      type: 'samples',
      samples: geometry.widths.map(w => ({ t: w.t, width: w.width })),
      interpolation: 'linear',
    },
  } satisfies RibbonBuildOptions;

  return buildRibbonGeometry(simplified, opacitySamples.length > 0
    ? {
        ...buildOptions,
        opacityProfile: { type: 'samples', samples: opacitySamples, interpolation: 'linear' },
      }
    : buildOptions);
}

// ─── Internal helpers ─────────────────────────────────────────────────────────

function _buildFrames(
  spine: readonly { x: number; y: number }[],
): readonly PathFrame[] {
  if (spine.length < 2) return [];

  const tangents = computeTangents(spine as Vec2[]);
  const normals  = computeNormals(spine as Vec2[]);
  const table    = buildArcLengthTable(spine as Vec2[]);
  const total    = table.totalLength;

  return spine.map((pt, i) => {
    const t        = total > 0 ? (table.cumulative[i] ?? 0) / total : 0;
    const distance = table.cumulative[i] ?? 0;
    const tangent  = tangents[i] ?? { x: 1, y: 0 };
    const normal   = normals[i]  ?? { x: 0, y: 1 };

    // Curvature: angle change between adjacent tangents / arc length
    let curvature = 0;
    if (i > 0 && i < spine.length - 1) {
      const prevT = tangents[i - 1] ?? tangent;
      const nextT = tangents[i + 1] ?? tangent;
      const cross = prevT.x * nextT.y - prevT.y * nextT.x;
      const dot   = Math.max(-1, Math.min(1, prevT.x * nextT.x + prevT.y * nextT.y));
      const angle = Math.atan2(Math.abs(cross), dot);
      const segLen = (table.segmentLengths[i - 1] ?? 0) + (table.segmentLengths[i] ?? 0);
      curvature = segLen > 0 ? (Math.sign(cross) * angle) / segLen : 0;
    }

    return {
      point: pt as Vec2,
      distance,
      t,
      segmentIndex: Math.max(0, i - 1),
      segmentT: 0,
      tangent,
      normal,
      curvature,
    };
  });
}
