/* eslint-disable @typescript-eslint/no-non-null-assertion --
   Mesh assembly guards paired edge counts before indexed access. */
import type { Vec2 } from '$lib/geometry';
import { computeNormals, computeTangents } from '$lib/paths';
import type {
  RibbonChunk,
  RibbonGeometry,
  RibbonMesh,
  RibbonPolygon,
  RibbonTriangulationOptions,
  RibbonVertex,
} from './types.ts';

export function triangulateRibbon(
  ribbon: RibbonGeometry | RibbonPolygon,
): RibbonMesh {
  return triangulatePolygon(ribbon);
}

export function triangulateRibbonChunk(
  chunk: RibbonChunk,
  options: RibbonTriangulationOptions = {},
): RibbonMesh {
  return triangulatePolygon(chunk.geometry, options);
}

function triangulatePolygon(
  ribbon: RibbonGeometry | RibbonPolygon,
  options: RibbonTriangulationOptions = {},
): RibbonMesh {
  const n = Math.min(ribbon.leftEdge.length, ribbon.rightEdge.length);
  if (n < 2) return { vertices: [], indices: [], bounds: ribbon.bounds };

  const spine = spineForRibbon(ribbon, n);
  const tangents = computeTangents(spine);
  const normals = computeNormals(spine);
  const widths = 'widths' in ribbon ? ribbon.widths : [];

  const vertices: RibbonVertex[] = [];
  for (let i = 0; i < n; i++) {
    const left = ribbon.leftEdge[i]!;
    const right = ribbon.rightEdge[i]!;
    const v = options.chunkLocalV ? i / (n - 1) : left.t;
    const tangent = tangents[i] ?? { x: 1, y: 0 };
    const normal = normals[i] ?? { x: 0, y: 1 };
    const width = widths[i]?.width ?? Math.hypot(left.x - right.x, left.y - right.y);
    const opacity = widths[i]?.opacity;

    vertices.push(vertex(left, 1, v, tangent, normal, 'left', width, opacity));
    vertices.push(vertex(right, 0, v, tangent, normal, 'right', width, opacity));
  }

  const indices: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    const left = i * 2;
    const right = left + 1;
    const nextLeft = left + 2;
    const nextRight = left + 3;
    indices.push(left, right, nextLeft, nextLeft, right, nextRight);
  }

  return { vertices, indices, bounds: ribbon.bounds };
}

function vertex(
  position: Vec2,
  u: number,
  v: number,
  tangent: Vec2,
  normal: Vec2,
  side: 'left' | 'right',
  width: number,
  opacity: number | undefined,
): RibbonVertex {
  const base = {
    position: { x: position.x, y: position.y },
    uv: [u, v] as const,
    tangent,
    normal,
    side,
    width,
    t: v,
    lateralD: (u - 0.5) * 2,
  } satisfies Omit<RibbonVertex, 'opacity'>;
  return opacity === undefined ? base : { ...base, opacity };
}

function spineForRibbon(ribbon: RibbonGeometry | RibbonPolygon, n: number): Vec2[] {
  if ('spine' in ribbon) return ribbon.spine.slice(0, n).map(p => ({ x: p.x, y: p.y }));
  return Array.from({ length: n }, (_, i) => {
    const left = ribbon.leftEdge[i]!;
    const right = ribbon.rightEdge[i]!;
    return {
      x: (left.x + right.x) * 0.5,
      y: (left.y + right.y) * 0.5,
    };
  });
}
