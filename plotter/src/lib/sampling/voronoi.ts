import {
  delaunayTriangulate,
  polygonArea,
  polygonCentroid,
  type DelaunayTriangulation,
  type Rect,
  type Vec2,
} from '$lib/geometry';

export interface VoronoiOptions {
  readonly epsilon?: number;
}

export interface VoronoiCell {
  readonly siteIndex: number;
  readonly sourceIndex: number;
  readonly site: Vec2;
  readonly polygon: readonly Vec2[];
  readonly area: number;
  readonly centroid: Vec2;
  readonly neighbors: readonly number[];
}

export interface VoronoiEdge {
  readonly a: Vec2;
  readonly b: Vec2;
  readonly cellA: number;
  readonly cellB: number | null;
  readonly boundary: boolean;
}

export interface VoronoiDiagram {
  readonly bounds: Rect;
  readonly sites: readonly Vec2[];
  readonly sourceIndices: readonly number[];
  readonly cells: readonly VoronoiCell[];
  readonly edges: readonly VoronoiEdge[];
  readonly delaunay: DelaunayTriangulation;
}

export interface LloydRelaxationOptions extends VoronoiOptions {
  readonly iterations: number;
}

interface MutableVoronoiCell extends Omit<VoronoiCell, 'neighbors'> {
  neighbors: number[];
}

interface MutableVoronoiEdge extends Omit<VoronoiEdge, 'boundary'> {
  cellB: number | null;
}

const DEFAULT_EPSILON = 1e-9;

export function voronoiDiagram(
  points: readonly Vec2[],
  bounds: Rect,
  options: VoronoiOptions = {},
): VoronoiDiagram {
  assertValidBounds(bounds);
  const epsilon = normalizeEpsilon(options.epsilon);
  const edgeEpsilon = epsilon > 0 ? epsilon : DEFAULT_EPSILON;
  const delaunay = delaunayTriangulate(points, { epsilon });
  const sites = delaunay.vertices.map(clonePoint);
  const sourceIndices = delaunay.sourceIndices.slice();
  const cells: MutableVoronoiCell[] = [];

  for (let siteIndex = 0; siteIndex < sites.length; siteIndex++) {
    const site = sites[siteIndex];
    if (!site) continue;
    const polygon = buildCellPolygon(siteIndex, sites, bounds, epsilon);
    const area = polygon.length >= 3 ? polygonArea(polygon) : 0;
    cells.push({
      siteIndex,
      sourceIndex: sourceIndices[siteIndex] ?? siteIndex,
      site: clonePoint(site),
      polygon,
      area,
      centroid: area > epsilon ? polygonCentroid(polygon) : clonePoint(site),
      neighbors: [],
    });
  }

  const edges = stitchEdges(cells, edgeEpsilon);
  return {
    bounds: cloneRect(bounds),
    sites,
    sourceIndices,
    cells: cells.map((cell) => ({
      ...cell,
      polygon: cell.polygon.map(clonePoint),
      neighbors: cell.neighbors.slice().sort((a, b) => a - b),
    })),
    edges: edges.map((edge) => ({
      ...edge,
      a: clonePoint(edge.a),
      b: clonePoint(edge.b),
      boundary: edge.cellB === null,
    })),
    delaunay,
  };
}

export function voronoiCells(
  points: readonly Vec2[],
  bounds: Rect,
  options: VoronoiOptions = {},
): Array<readonly Vec2[]> {
  return voronoiDiagram(points, bounds, options).cells.map((cell) => cell.polygon.map(clonePoint));
}

export function lloydRelaxation(
  points: readonly Vec2[],
  bounds: Rect,
  options: LloydRelaxationOptions,
): Vec2[] {
  assertValidBounds(bounds);
  if (!Number.isFinite(options.iterations) || options.iterations < 0) {
    throw new Error('iterations must be a non-negative finite number');
  }

  const epsilon = normalizeEpsilon(options.epsilon);
  let current = delaunayTriangulate(points, { epsilon }).vertices.map(clonePoint);
  const iterations = Math.floor(options.iterations);
  for (let index = 0; index < iterations; index++) {
    const diagram = voronoiDiagram(current, bounds, { epsilon });
    current = diagram.cells.map((cell) => (
      cell.polygon.length >= 3 && cell.area > epsilon ? clonePoint(cell.centroid) : clonePoint(cell.site)
    ));
  }
  return current;
}

function buildCellPolygon(
  siteIndex: number,
  sites: readonly Vec2[],
  bounds: Rect,
  epsilon: number,
): Vec2[] {
  const site = sites[siteIndex];
  if (!site) return [];
  let polygon = boundsRing(bounds);
  for (let index = 0; index < sites.length; index++) {
    if (index === siteIndex) continue;
    const other = sites[index];
    if (!other) continue;
    polygon = clipToCloserHalfPlane(polygon, site, other, epsilon);
    if (polygon.length === 0) return [];
  }
  return polygon;
}

function clipToCloserHalfPlane(
  polygon: readonly Vec2[],
  site: Vec2,
  other: Vec2,
  epsilon: number,
): Vec2[] {
  if (polygon.length === 0) return [];
  const normal = {
    x: 2 * (other.x - site.x),
    y: 2 * (other.y - site.y),
  };
  const limit = other.x * other.x + other.y * other.y - site.x * site.x - site.y * site.y;
  const out: Vec2[] = [];

  for (let index = 0; index < polygon.length; index++) {
    const current = polygon[index];
    const previous = polygon[(index + polygon.length - 1) % polygon.length];
    if (!current || !previous) continue;
    const currentInside = isInsideHalfPlane(current, normal, limit, epsilon);
    const previousInside = isInsideHalfPlane(previous, normal, limit, epsilon);

    if (currentInside) {
      if (!previousInside) out.push(lineIntersection(previous, current, normal, limit));
      out.push(clonePoint(current));
    } else if (previousInside) {
      out.push(lineIntersection(previous, current, normal, limit));
    }
  }

  return cleanPolygon(out, epsilon);
}

function stitchEdges(cells: MutableVoronoiCell[], epsilon: number): MutableVoronoiEdge[] {
  const byKey = new Map<string, MutableVoronoiEdge>();
  const edges: MutableVoronoiEdge[] = [];
  for (const cell of cells) {
    const polygon = cell.polygon;
    if (polygon.length < 2) continue;
    for (let index = 0; index < polygon.length; index++) {
      const a = polygon[index];
      const b = polygon[(index + 1) % polygon.length];
      if (!a || !b || distanceSq(a, b) <= epsilon * epsilon) continue;
      const key = segmentKey(a, b, epsilon);
      const existing = byKey.get(key);
      if (!existing) {
        const edge: MutableVoronoiEdge = {
          a: clonePoint(a),
          b: clonePoint(b),
          cellA: cell.siteIndex,
          cellB: null,
        };
        byKey.set(key, edge);
        edges.push(edge);
      } else if (existing.cellA !== cell.siteIndex && existing.cellB === null) {
        existing.cellB = cell.siteIndex;
        addNeighbor(cells, existing.cellA, cell.siteIndex);
        addNeighbor(cells, cell.siteIndex, existing.cellA);
      }
    }
  }
  return edges;
}

function addNeighbor(cells: MutableVoronoiCell[], cellIndex: number, neighbor: number): void {
  const cell = cells[cellIndex];
  if (!cell || cell.neighbors.includes(neighbor)) return;
  cell.neighbors.push(neighbor);
}

function isInsideHalfPlane(point: Vec2, normal: Vec2, limit: number, epsilon: number): boolean {
  return normal.x * point.x + normal.y * point.y <= limit + epsilon;
}

function lineIntersection(a: Vec2, b: Vec2, normal: Vec2, limit: number): Vec2 {
  const ab = { x: b.x - a.x, y: b.y - a.y };
  const denominator = normal.x * ab.x + normal.y * ab.y;
  if (Math.abs(denominator) <= Number.EPSILON) {
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  }
  const t = (limit - normal.x * a.x - normal.y * a.y) / denominator;
  const clamped = Math.max(0, Math.min(1, t));
  return { x: a.x + ab.x * clamped, y: a.y + ab.y * clamped };
}

function cleanPolygon(points: readonly Vec2[], epsilon: number): Vec2[] {
  const cleaned: Vec2[] = [];
  const thresholdSq = epsilon * epsilon;
  for (const point of points) {
    const previous = cleaned[cleaned.length - 1];
    if (previous && distanceSq(previous, point) <= thresholdSq) continue;
    cleaned.push(clonePoint(point));
  }
  if (cleaned.length > 1 && distanceSq(cleaned[0] as Vec2, cleaned[cleaned.length - 1] as Vec2) <= thresholdSq) {
    cleaned.pop();
  }
  return cleaned.length >= 3 ? cleaned : [];
}

function boundsRing(bounds: Rect): Vec2[] {
  return [
    { x: bounds.x, y: bounds.y },
    { x: bounds.x + bounds.width, y: bounds.y },
    { x: bounds.x + bounds.width, y: bounds.y + bounds.height },
    { x: bounds.x, y: bounds.y + bounds.height },
  ];
}

function segmentKey(a: Vec2, b: Vec2, epsilon: number): string {
  const aKey = pointKey(a, epsilon);
  const bKey = pointKey(b, epsilon);
  return aKey < bKey ? `${aKey}|${bKey}` : `${bKey}|${aKey}`;
}

function pointKey(point: Vec2, epsilon: number): string {
  return `${Math.round(point.x / epsilon)}:${Math.round(point.y / epsilon)}`;
}

function distanceSq(a: Vec2, b: Vec2): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
}

function normalizeEpsilon(value: number | undefined): number {
  if (value === undefined) return DEFAULT_EPSILON;
  if (!Number.isFinite(value)) throw new Error('epsilon must be finite');
  return Math.max(0, value);
}

function assertValidBounds(bounds: Rect): void {
  if (
    !Number.isFinite(bounds.x) ||
    !Number.isFinite(bounds.y) ||
    !Number.isFinite(bounds.width) ||
    !Number.isFinite(bounds.height) ||
    bounds.width <= 0 ||
    bounds.height <= 0
  ) {
    throw new Error('Voronoi bounds must be finite with positive width and height');
  }
}

function clonePoint(point: Vec2): Vec2 {
  return { x: point.x, y: point.y };
}

function cloneRect(rect: Rect): Rect {
  return { x: rect.x, y: rect.y, width: rect.width, height: rect.height };
}
