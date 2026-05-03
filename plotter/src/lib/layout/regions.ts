import { pointInPolygon, type Vec2 } from '$lib/geometry';
import { gridToCanvasPoint } from './frame.ts';
import { mergeAxisAlignedSegments } from './outlines.ts';
import type {
  CanvasRegionLoop,
  CanvasRegionPolygon,
  GridCoord,
  GridFrame,
  GridRect,
  GridRegionLoop,
  GridRegionLoopWinding,
  GridRegionPolygon,
  GridRegionPolygonMode,
  LayoutSegment,
} from './types.ts';

interface DirectedEdge {
  readonly from: GridCoord;
  readonly to: GridCoord;
}

interface RawLoop {
  readonly points: readonly GridCoord[];
  readonly signedArea: number;
}

function cellKey(coord: GridCoord): string {
  return `${coord.col},${coord.row}`;
}

function vertexKey(coord: GridCoord): string {
  return `${coord.col},${coord.row}`;
}

function normalizeCells(cells: readonly GridCoord[]): GridCoord[] {
  return [...new Map(cells.map((cell) => [cellKey(cell), cell])).values()]
    .sort((a, b) => a.row - b.row || a.col - b.col);
}

export function gridRegionToAABB(cells: readonly GridCoord[]): GridRect | null {
  if (cells.length === 0) return null;
  let minCol = Infinity;
  let maxCol = -Infinity;
  let minRow = Infinity;
  let maxRow = -Infinity;
  for (const cell of cells) {
    minCol = Math.min(minCol, cell.col);
    maxCol = Math.max(maxCol, cell.col);
    minRow = Math.min(minRow, cell.row);
    maxRow = Math.max(maxRow, cell.row);
  }
  return { col: minCol, row: minRow, columns: maxCol - minCol + 1, rows: maxRow - minRow + 1 };
}

export function componentToGridRects(cells: readonly GridCoord[]): readonly GridRect[] {
  const rows = new Map<number, GridCoord[]>();
  for (const cell of normalizeCells(cells)) {
    rows.set(cell.row, [...(rows.get(cell.row) ?? []), cell]);
  }

  const rowRuns: GridRect[] = [];
  for (const [row, rowCells] of [...rows.entries()].sort((a, b) => a[0] - b[0])) {
    const sorted = [...rowCells].sort((a, b) => a.col - b.col);
    let start = sorted[0]?.col;
    let previous = start;
    if (start === undefined || previous === undefined) continue;
    for (const cell of sorted.slice(1)) {
      if (cell.col === previous + 1) {
        previous = cell.col;
        continue;
      }
      rowRuns.push({ col: start, row, columns: previous - start + 1, rows: 1 });
      start = cell.col;
      previous = cell.col;
    }
    rowRuns.push({ col: start, row, columns: previous - start + 1, rows: 1 });
  }

  const merged: GridRect[] = [];
  for (const run of rowRuns) {
    const last = merged[merged.length - 1];
    if (
      last &&
      last.col === run.col &&
      last.columns === run.columns &&
      last.row + last.rows === run.row
    ) {
      merged[merged.length - 1] = { ...last, rows: last.rows + 1 };
    } else {
      merged.push(run);
    }
  }
  return merged;
}

function boundaryEdges(cells: readonly GridCoord[]): DirectedEdge[] {
  const normalized = normalizeCells(cells);
  const set = new Set(normalized.map(cellKey));
  const edges: DirectedEdge[] = [];
  for (const cell of normalized) {
    if (!set.has(`${cell.col},${cell.row - 1}`)) {
      edges.push({ from: { col: cell.col, row: cell.row }, to: { col: cell.col + 1, row: cell.row } });
    }
    if (!set.has(`${cell.col + 1},${cell.row}`)) {
      edges.push({ from: { col: cell.col + 1, row: cell.row }, to: { col: cell.col + 1, row: cell.row + 1 } });
    }
    if (!set.has(`${cell.col},${cell.row + 1}`)) {
      edges.push({ from: { col: cell.col + 1, row: cell.row + 1 }, to: { col: cell.col, row: cell.row + 1 } });
    }
    if (!set.has(`${cell.col - 1},${cell.row}`)) {
      edges.push({ from: { col: cell.col, row: cell.row + 1 }, to: { col: cell.col, row: cell.row } });
    }
  }
  return edges;
}

export function gridRegionToOutlineSegments(cells: readonly GridCoord[]): readonly LayoutSegment[] {
  const segments = boundaryEdges(cells).map((edge): LayoutSegment => ({
    x1: edge.from.col,
    y1: edge.from.row,
    x2: edge.to.col,
    y2: edge.to.row,
    axis: edge.from.row === edge.to.row ? 'horizontal' : 'vertical',
    kind: 'boundary',
  }));
  return mergeAxisAlignedSegments(segments);
}

function directionIndex(edge: DirectedEdge): number {
  const dc = Math.sign(edge.to.col - edge.from.col);
  const dr = Math.sign(edge.to.row - edge.from.row);
  if (dc > 0) return 0;
  if (dr > 0) return 1;
  if (dc < 0) return 2;
  return 3;
}

function turnPriority(previous: DirectedEdge, candidate: DirectedEdge): number {
  const turn = (directionIndex(candidate) - directionIndex(previous) + 4) % 4;
  const priorities = [1, 0, 3, 2];
  const index = priorities.indexOf(turn);
  return index === -1 ? priorities.length : index;
}

function signedArea(points: readonly GridCoord[]): number {
  let area = 0;
  for (let index = 0; index < points.length; index++) {
    const start = points[index];
    const end = points[(index + 1) % points.length];
    if (!start || !end) continue;
    area += start.col * end.row - end.col * start.row;
  }
  return area / 2;
}

function traceLoops(cells: readonly GridCoord[]): RawLoop[] {
  const edges = boundaryEdges(cells);
  const outgoing = new Map<string, number[]>();
  for (let index = 0; index < edges.length; index++) {
    const edge = edges[index];
    if (!edge) continue;
    const key = vertexKey(edge.from);
    outgoing.set(key, [...(outgoing.get(key) ?? []), index]);
  }

  const used = new Uint8Array(edges.length);
  const loops: RawLoop[] = [];
  for (let startIndex = 0; startIndex < edges.length; startIndex++) {
    if (used[startIndex] === 1) continue;
    const startEdge = edges[startIndex];
    if (!startEdge) continue;
    const points: GridCoord[] = [startEdge.from];
    let currentIndex = startIndex;
    let guard = 0;

    while (guard++ < edges.length + 1) {
      const edge = edges[currentIndex];
      if (!edge) break;
      used[currentIndex] = 1;
      points.push(edge.to);
      if (vertexKey(edge.to) === vertexKey(startEdge.from)) break;

      const candidates = (outgoing.get(vertexKey(edge.to)) ?? [])
        .filter((candidateIndex) => used[candidateIndex] === 0)
        .sort((a, b) => {
          const edgeA = edges[a];
          const edgeB = edges[b];
          if (!edgeA || !edgeB) return 0;
          return turnPriority(edge, edgeA) - turnPriority(edge, edgeB);
        });
      const next = candidates[0];
      if (next === undefined) break;
      currentIndex = next;
    }

    const last = points[points.length - 1];
    if (last && vertexKey(last) === vertexKey(points[0] ?? last)) points.pop();
    const uniquePoints = new Set(points.map(vertexKey));
    const area = signedArea(points);
    if (uniquePoints.size >= 4 && Math.abs(area) > Number.EPSILON) {
      loops.push({ points, signedArea: area });
    }
  }
  return loops;
}

function loopBounds(loop: GridRegionLoop): GridRect {
  let minCol = Infinity;
  let maxCol = -Infinity;
  let minRow = Infinity;
  let maxRow = -Infinity;
  for (const point of loop.points) {
    minCol = Math.min(minCol, point.col);
    maxCol = Math.max(maxCol, point.col);
    minRow = Math.min(minRow, point.row);
    maxRow = Math.max(maxRow, point.row);
  }
  return { col: minCol, row: minRow, columns: maxCol - minCol, rows: maxRow - minRow };
}

function centroid(points: readonly GridCoord[]): Vec2 {
  let x = 0;
  let y = 0;
  for (const point of points) {
    x += point.col;
    y += point.row;
  }
  return { x: x / points.length, y: y / points.length };
}

function representativePoint(loop: RawLoop): Vec2 {
  const first = loop.points[0] ?? { col: 0, row: 0 };
  const center = centroid(loop.points);
  const dx = center.x - first.col;
  const dy = center.y - first.row;
  const length = Math.hypot(dx, dy) || 1;
  return {
    x: first.col + (dx / length) * 1e-7,
    y: first.row + (dy / length) * 1e-7,
  };
}

function toVecLoop(loop: RawLoop): readonly Vec2[] {
  return loop.points.map((point) => ({ x: point.col, y: point.row }));
}

function classifyLoops(rawLoops: readonly RawLoop[]): GridRegionLoop[] {
  return rawLoops.map((loop, index) => {
    const representative = representativePoint(loop);
    const depth = rawLoops.reduce((count, candidate, candidateIndex) => {
      if (candidateIndex === index || Math.abs(candidate.signedArea) <= Math.abs(loop.signedArea)) return count;
      return pointInPolygon(representative, toVecLoop(candidate)) ? count + 1 : count;
    }, 0);
    const winding: GridRegionLoopWinding = loop.signedArea >= 0 ? 'clockwise' : 'counterClockwise';
    return { points: loop.points, signedArea: loop.signedArea, winding, depth };
  });
}

function cellRectPolygon(cell: GridCoord): GridRegionPolygon {
  const outer: GridRegionLoop = {
    points: [
      { col: cell.col, row: cell.row },
      { col: cell.col + 1, row: cell.row },
      { col: cell.col + 1, row: cell.row + 1 },
      { col: cell.col, row: cell.row + 1 },
    ],
    signedArea: 1,
    winding: 'clockwise',
    depth: 0,
  };
  return { outer, holes: [], bounds: { col: cell.col, row: cell.row, columns: 1, rows: 1 } };
}

export function gridRegionToPolygons(
  cells: readonly GridCoord[],
  options: { readonly mode?: GridRegionPolygonMode } = {},
): readonly GridRegionPolygon[] {
  if (cells.length === 0) return [];
  if (options.mode === 'cellRects') return normalizeCells(cells).map(cellRectPolygon);

  const loops = classifyLoops(traceLoops(cells));
  const polygons: GridRegionPolygon[] = [];
  const outers = loops
    .filter((loop) => loop.depth % 2 === 0)
    .sort((a, b) => a.depth - b.depth || Math.abs(b.signedArea) - Math.abs(a.signedArea));

  for (const outer of outers) {
    const outerVec = outer.points.map((point) => ({ x: point.col, y: point.row }));
    const holes = loops.filter((loop) => {
      if (loop.depth !== outer.depth + 1) return false;
      return pointInPolygon(representativePoint(loop), outerVec);
    });
    polygons.push({ outer, holes, bounds: loopBounds(outer) });
  }
  return polygons;
}

function canvasLoop(frame: GridFrame, loop: GridRegionLoop): CanvasRegionLoop {
  return {
    points: loop.points.map((point) => gridToCanvasPoint(frame, point)),
    signedArea: loop.signedArea * frame.cellWidth * frame.cellHeight,
    winding: loop.winding,
    depth: loop.depth,
  };
}

function canvasBounds(frame: GridFrame, bounds: GridRect) {
  const min = gridToCanvasPoint(frame, bounds);
  const max = gridToCanvasPoint(frame, { col: bounds.col + bounds.columns, row: bounds.row + bounds.rows });
  return { x: min.x, y: min.y, width: max.x - min.x, height: max.y - min.y };
}

export function gridRegionToCanvasPolygons(
  frame: GridFrame,
  cells: readonly GridCoord[],
  options: { readonly mode?: GridRegionPolygonMode } = {},
): readonly CanvasRegionPolygon[] {
  return gridRegionToPolygons(cells, options).map((polygon) => ({
    outer: canvasLoop(frame, polygon.outer),
    holes: polygon.holes.map((hole) => canvasLoop(frame, hole)),
    bounds: canvasBounds(frame, polygon.bounds),
  }));
}
