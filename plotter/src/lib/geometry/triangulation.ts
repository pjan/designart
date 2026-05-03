import Delaunator from 'delaunator';
import earcut from 'earcut';
import { unionAABB } from './bounds.ts';
import {
  polygonSet,
  polygonSetFromPolygon,
  polygonSetFromRing,
  type PolygonRegion,
  type PolygonRing,
  type PolygonSet,
} from './boolean.ts';
import type { AABB, Polygon, Vec2 } from './types.ts';

export type TriangleIndexBuffer = readonly number[];

export interface TriangleMesh {
  readonly vertices: readonly Vec2[];
  readonly triangles: TriangleIndexBuffer;
}

export type PolygonTriangulationInput =
  | PolygonRing
  | Polygon
  | PolygonRegion
  | PolygonSet;

export interface PolygonTriangulationOptions {
  readonly epsilon?: number;
  readonly clean?: boolean;
}

export interface DelaunayTriangulation extends TriangleMesh {
  readonly halfedges: readonly number[];
  readonly hull: readonly number[];
  readonly sourceIndices: readonly number[];
}

export interface DelaunayTriangulationOptions {
  readonly epsilon?: number;
}

const DEFAULT_EPSILON = 1e-9;

export function triangleMeshTriangles(mesh: TriangleMesh): Array<readonly [Vec2, Vec2, Vec2]> {
  const triangles: Array<readonly [Vec2, Vec2, Vec2]> = [];
  for (let i = 0; i + 2 < mesh.triangles.length; i += 3) {
    const a = mesh.vertices[mesh.triangles[i] ?? -1];
    const b = mesh.vertices[mesh.triangles[i + 1] ?? -1];
    const c = mesh.vertices[mesh.triangles[i + 2] ?? -1];
    if (!a || !b || !c) continue;
    triangles.push([clonePoint(a), clonePoint(b), clonePoint(c)]);
  }
  return triangles;
}

export function triangleMeshArea(mesh: TriangleMesh): number {
  let area = 0;
  for (const [a, b, c] of triangleMeshTriangles(mesh)) {
    area += Math.abs(signedTriangleArea(a, b, c));
  }
  return area;
}

export function triangleMeshBounds(mesh: TriangleMesh): AABB {
  let bounds: AABB | null = null;
  for (const point of mesh.vertices) {
    assertFinitePoint(point);
    const pointBounds = { minX: point.x, minY: point.y, maxX: point.x, maxY: point.y };
    bounds = bounds ? unionAABB(bounds, pointBounds) : pointBounds;
  }
  return bounds ?? { minX: 0, minY: 0, maxX: 0, maxY: 0 };
}

export function triangulatePolygonRing(
  points: PolygonRing,
  options: PolygonTriangulationOptions = {},
): TriangleMesh {
  return triangulatePolygonSet(polygonSetFromRing(points, options), options);
}

export function triangulatePolygonRegion(
  region: PolygonRegion,
  options: PolygonTriangulationOptions = {},
): TriangleMesh {
  return triangulatePolygonSet(polygonSet([region], options), options);
}

export function triangulatePolygonSet(
  set: PolygonSet,
  options: PolygonTriangulationOptions = {},
): TriangleMesh {
  const normalized = polygonSet(set.regions, options);
  const vertices: Vec2[] = [];
  const triangles: number[] = [];

  for (const region of normalized.regions) {
    const mesh = triangulateRegion(region);
    const offset = vertices.length;
    vertices.push(...mesh.vertices);
    triangles.push(...mesh.triangles.map((index) => index + offset));
  }

  return { vertices, triangles };
}

export function triangulatePolygon(
  input: PolygonTriangulationInput,
  options: PolygonTriangulationOptions = {},
): TriangleMesh {
  if (Array.isArray(input)) return triangulatePolygonRing(input, options);
  if ('regions' in input) return triangulatePolygonSet(input, options);
  if ('outer' in input) return triangulatePolygonRegion(input, options);
  if ('type' in input) return triangulatePolygonSet(polygonSetFromPolygon(input, options), options);
  return triangulatePolygonRing(input, options);
}

export function delaunayTriangulate(
  points: readonly Vec2[],
  options: DelaunayTriangulationOptions = {},
): DelaunayTriangulation {
  const { vertices, sourceIndices } = dedupePoints(points, options.epsilon ?? DEFAULT_EPSILON);
  if (vertices.length === 0) {
    return { vertices: [], triangles: [], halfedges: [], hull: [], sourceIndices: [] };
  }
  if (vertices.length === 1) {
    return { vertices, triangles: [], halfedges: [], hull: [0], sourceIndices };
  }
  if (vertices.length === 2) {
    return { vertices, triangles: [], halfedges: [], hull: [0, 1], sourceIndices };
  }

  const delaunay = Delaunator.from(vertices, point => point.x, point => point.y);
  const triangles = normalizeTriangleWinding(Array.from(delaunay.triangles), vertices);
  return {
    vertices: vertices.map(clonePoint),
    triangles,
    halfedges: buildHalfedges(triangles),
    hull: normalizeHull(Array.from(delaunay.hull), vertices),
    sourceIndices,
  };
}

function triangulateRegion(region: PolygonRegion): TriangleMesh {
  const rawVertices: Vec2[] = [];
  const flat: number[] = [];
  const holes: number[] = [];
  appendRing(region.outer, rawVertices, flat);
  for (const hole of region.holes ?? []) {
    if (hole.length < 3) continue;
    holes.push(rawVertices.length);
    appendRing(hole, rawVertices, flat);
  }
  if (rawVertices.length < 3) return { vertices: [], triangles: [] };

  const rawTriangles = earcut(flat, holes.length > 0 ? holes : undefined, 2);
  return compactMesh(rawVertices, rawTriangles);
}

function appendRing(ring: PolygonRing, vertices: Vec2[], flat: number[]): void {
  for (const point of ring) {
    assertFinitePoint(point);
    vertices.push(clonePoint(point));
    flat.push(point.x, point.y);
  }
}

function compactMesh(rawVertices: readonly Vec2[], rawTriangles: readonly number[]): TriangleMesh {
  const used = new Set(rawTriangles);
  const oldToNew = new Map<number, number>();
  const vertices: Vec2[] = [];
  for (let oldIndex = 0; oldIndex < rawVertices.length; oldIndex++) {
    if (!used.has(oldIndex)) continue;
    const point = rawVertices[oldIndex];
    if (!point) continue;
    oldToNew.set(oldIndex, vertices.length);
    vertices.push(clonePoint(point));
  }

  const triangles: number[] = [];
  for (let i = 0; i + 2 < rawTriangles.length; i += 3) {
    const a = oldToNew.get(rawTriangles[i] ?? -1);
    const b = oldToNew.get(rawTriangles[i + 1] ?? -1);
    const c = oldToNew.get(rawTriangles[i + 2] ?? -1);
    if (a === undefined || b === undefined || c === undefined) continue;
    triangles.push(a, b, c);
  }
  return { vertices, triangles };
}

function dedupePoints(points: readonly Vec2[], epsilon: number): {
  vertices: Vec2[];
  sourceIndices: number[];
} {
  const threshold = Math.max(0, epsilon);
  const vertices: Vec2[] = [];
  const sourceIndices: number[] = [];
  for (let sourceIndex = 0; sourceIndex < points.length; sourceIndex++) {
    const point = points[sourceIndex];
    if (!point) continue;
    assertFinitePoint(point);
    if (vertices.some((candidate) => pointsEqual(candidate, point, threshold))) continue;
    vertices.push(clonePoint(point));
    sourceIndices.push(sourceIndex);
  }
  return { vertices, sourceIndices };
}

function normalizeTriangleWinding(triangles: number[], vertices: readonly Vec2[]): number[] {
  const out = triangles.slice();
  for (let i = 0; i + 2 < out.length; i += 3) {
    const a = vertices[out[i] ?? -1];
    const b = vertices[out[i + 1] ?? -1];
    const c = vertices[out[i + 2] ?? -1];
    if (!a || !b || !c) continue;
    if (signedTriangleArea(a, b, c) < 0) {
      const tmp = out[i + 1];
      out[i + 1] = out[i + 2] as number;
      out[i + 2] = tmp as number;
    }
  }
  return out;
}

function buildHalfedges(triangles: readonly number[]): number[] {
  const halfedges = Array.from({ length: triangles.length }, () => -1);
  const edges = new Map<string, number>();
  for (let edge = 0; edge < triangles.length; edge++) {
    const triStart = edge - (edge % 3);
    const next = triStart + ((edge + 1) % 3);
    const start = triangles[edge];
    const end = triangles[next];
    if (start === undefined || end === undefined) continue;
    const reverseKey = edgeKey(end, start);
    const twin = edges.get(reverseKey);
    if (twin === undefined) {
      edges.set(edgeKey(start, end), edge);
    } else {
      halfedges[edge] = twin;
      halfedges[twin] = edge;
    }
  }
  return halfedges;
}

function edgeKey(start: number, end: number): string {
  return `${start}:${end}`;
}

function normalizeHull(hull: number[], vertices: readonly Vec2[]): number[] {
  if (hull.length < 3) return hull;
  let area = 0;
  for (let i = 0; i < hull.length; i++) {
    const a = vertices[hull[i] ?? -1];
    const b = vertices[hull[(i + 1) % hull.length] ?? -1];
    if (!a || !b) continue;
    area += a.x * b.y - b.x * a.y;
  }
  return area < 0 ? hull.reverse() : hull;
}

function pointsEqual(a: Vec2, b: Vec2, epsilon: number): boolean {
  return Math.abs(a.x - b.x) <= epsilon && Math.abs(a.y - b.y) <= epsilon;
}

function signedTriangleArea(a: Vec2, b: Vec2, c: Vec2): number {
  return ((b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y)) / 2;
}

function clonePoint(point: Vec2): Vec2 {
  return { x: point.x, y: point.y };
}

function assertFinitePoint(point: Vec2): void {
  if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) {
    throw new Error('Triangulation points must have finite coordinates');
  }
}
