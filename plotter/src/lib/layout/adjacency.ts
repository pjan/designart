import type { GridDirection8, GridRect, RectAdjacency, RectAdjacencyGraph } from './types.ts';
import { assertGridRect, gridRectsOverlap } from './rect.ts';

function idFor(rect: GridRect, fallback: string): string {
  return rect.id ?? fallback;
}

function edgeAdjacency(a: GridRect, b: GridRect): { direction: GridDirection8; sharedLength: number } | null {
  const aRight = a.col + a.columns;
  const bRight = b.col + b.columns;
  const aBottom = a.row + a.rows;
  const bBottom = b.row + b.rows;
  const verticalOverlap = Math.min(aBottom, bBottom) - Math.max(a.row, b.row);
  const horizontalOverlap = Math.min(aRight, bRight) - Math.max(a.col, b.col);

  if (aRight === b.col && verticalOverlap > 0) return { direction: 'right', sharedLength: verticalOverlap };
  if (bRight === a.col && verticalOverlap > 0) return { direction: 'left', sharedLength: verticalOverlap };
  if (aBottom === b.row && horizontalOverlap > 0) return { direction: 'down', sharedLength: horizontalOverlap };
  if (bBottom === a.row && horizontalOverlap > 0) return { direction: 'up', sharedLength: horizontalOverlap };
  return null;
}

function cornerDirection(a: GridRect, b: GridRect): GridDirection8 | null {
  const aRight = a.col + a.columns;
  const bRight = b.col + b.columns;
  const aBottom = a.row + a.rows;
  const bBottom = b.row + b.rows;
  if (aRight === b.col && aBottom === b.row) return 'downRight';
  if (a.col === bRight && aBottom === b.row) return 'downLeft';
  if (aRight === b.col && a.row === bBottom) return 'upRight';
  if (a.col === bRight && a.row === bBottom) return 'upLeft';
  return null;
}

export function rectsAdjacent(a: GridRect, b: GridRect, mode: 'edge' | 'touching' = 'edge'): RectAdjacency | null {
  assertGridRect(a);
  assertGridRect(b);
  const aId = idFor(a, 'a');
  const bId = idFor(b, 'b');
  if (gridRectsOverlap(a, b)) return { a: aId, b: bId, kind: 'overlap' };
  const edge = edgeAdjacency(a, b);
  if (edge) return { a: aId, b: bId, kind: 'edge', direction: edge.direction, sharedLength: edge.sharedLength };
  const corner = mode === 'touching' ? cornerDirection(a, b) : null;
  if (corner) return { a: aId, b: bId, kind: 'corner', direction: corner, sharedLength: 0 };
  return null;
}

export function buildRectAdjacencyGraph(
  rects: readonly GridRect[],
  mode: 'edge' | 'touching' = 'edge',
): RectAdjacencyGraph {
  const seen = new Set<string>();
  const nodes = rects.map((rect, index) => {
    const id = idFor(rect, String(index));
    if (seen.has(id)) throw new Error(`Duplicate GridRect id: ${id}`);
    seen.add(id);
    return id;
  });
  const edges: RectAdjacency[] = [];
  for (let i = 0; i < rects.length; i++) {
    for (let j = i + 1; j < rects.length; j++) {
      const a = rects[i];
      const b = rects[j];
      if (!a || !b) continue;
      const edge = rectsAdjacent({ ...a, id: nodes[i] }, { ...b, id: nodes[j] }, mode);
      if (edge) edges.push(edge);
    }
  }
  return { nodes, edges };
}

export function connectedRectComponents(graph: RectAdjacencyGraph): readonly string[][] {
  const adjacency = new Map<string, string[]>();
  for (const node of graph.nodes) adjacency.set(node, []);
  for (const edge of graph.edges) {
    adjacency.get(edge.a)?.push(edge.b);
    adjacency.get(edge.b)?.push(edge.a);
  }
  const seen = new Set<string>();
  const components: string[][] = [];
  for (const node of graph.nodes) {
    if (seen.has(node)) continue;
    const stack = [node];
    const component: string[] = [];
    seen.add(node);
    while (stack.length > 0) {
      const current = stack.pop();
      if (!current) continue;
      component.push(current);
      for (const next of adjacency.get(current) ?? []) {
        if (seen.has(next)) continue;
        seen.add(next);
        stack.push(next);
      }
    }
    components.push(component.sort());
  }
  return components;
}
