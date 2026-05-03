import type { GridFrame, GridRect, LayoutSegment, OutlineOptions } from './types.ts';
import { segmentToCanvasSegment } from './frame.ts';

type EdgeKey = string;

function edgeKey(segment: LayoutSegment): EdgeKey {
  const a = segment.axis === 'horizontal'
    ? [Math.min(segment.x1, segment.x2), segment.y1, Math.max(segment.x1, segment.x2), segment.y2]
    : [segment.x1, Math.min(segment.y1, segment.y2), segment.x2, Math.max(segment.y1, segment.y2)];
  return `${segment.axis}:${a.join(',')}`;
}

function edgesForRect(rect: GridRect): LayoutSegment[] {
  const x1 = rect.col;
  const y1 = rect.row;
  const x2 = rect.col + rect.columns;
  const y2 = rect.row + rect.rows;
  return [
    { x1, y1, x2, y2: y1, axis: 'horizontal', kind: 'boundary', role: rect.role },
    { x1, y1: y2, x2, y2, axis: 'horizontal', kind: 'boundary', role: rect.role },
    { x1, y1, x2: x1, y2, axis: 'vertical', kind: 'boundary', role: rect.role },
    { x1: x2, y1, x2, y2, axis: 'vertical', kind: 'boundary', role: rect.role },
  ];
}

export function mergeAxisAlignedSegments(segments: readonly LayoutSegment[]): readonly LayoutSegment[] {
  const groups = new Map<string, LayoutSegment[]>();
  for (const segment of segments) {
    const key = segment.axis === 'horizontal' ? `h:${segment.y1}` : `v:${segment.x1}`;
    groups.set(key, [...(groups.get(key) ?? []), segment]);
  }
  const out: LayoutSegment[] = [];
  for (const group of groups.values()) {
    const sorted = [...group].sort((a, b) => (
      a.axis === 'horizontal'
        ? Math.min(a.x1, a.x2) - Math.min(b.x1, b.x2)
        : Math.min(a.y1, a.y2) - Math.min(b.y1, b.y2)
    ));
    for (const segment of sorted) {
      const last = out[out.length - 1];
      if (
        last &&
        last.axis === segment.axis &&
        last.kind === segment.kind &&
        ((segment.axis === 'horizontal' && last.y1 === segment.y1 && Math.max(last.x1, last.x2) >= Math.min(segment.x1, segment.x2)) ||
          (segment.axis === 'vertical' && last.x1 === segment.x1 && Math.max(last.y1, last.y2) >= Math.min(segment.y1, segment.y2)))
      ) {
        if (segment.axis === 'horizontal') {
          out[out.length - 1] = { ...last, x1: Math.min(last.x1, last.x2, segment.x1, segment.x2), x2: Math.max(last.x1, last.x2, segment.x1, segment.x2) };
        } else {
          out[out.length - 1] = { ...last, y1: Math.min(last.y1, last.y2, segment.y1, segment.y2), y2: Math.max(last.y1, last.y2, segment.y1, segment.y2) };
        }
      } else {
        out.push(segment);
      }
    }
  }
  return out;
}

export function rectsToOutlineSegments(rects: readonly GridRect[], options: OutlineOptions = {}): readonly LayoutSegment[] {
  const counts = new Map<EdgeKey, { segment: LayoutSegment; count: number }>();
  for (const rect of rects) {
    for (const edge of edgesForRect(rect)) {
      const key = edgeKey(edge);
      const existing = counts.get(key);
      counts.set(key, { segment: edge, count: (existing?.count ?? 0) + 1 });
    }
  }
  let segments: LayoutSegment[] = [...counts.values()]
    .filter((entry) => options.includeInteriorEdges || entry.count === 1)
    .map((entry) => ({ ...entry.segment, kind: entry.count > 1 ? 'interior' as const : 'boundary' as const }));
  if (options.mergeCollinear ?? true) segments = [...mergeAxisAlignedSegments(segments)];
  if (options.extendFullSpanBy && options.extendFullSpanBy !== 0 && rects.length > 0) {
    const minCol = Math.min(...rects.map((rect) => rect.col));
    const maxCol = Math.max(...rects.map((rect) => rect.col + rect.columns));
    const minRow = Math.min(...rects.map((rect) => rect.row));
    const maxRow = Math.max(...rects.map((rect) => rect.row + rect.rows));
    const amount = options.extendFullSpanBy;
    segments = segments.map((segment) => {
      if (segment.axis === 'horizontal' && Math.min(segment.x1, segment.x2) <= minCol && Math.max(segment.x1, segment.x2) >= maxCol) {
        return { ...segment, x1: minCol - amount, x2: maxCol + amount, kind: 'extended' };
      }
      if (segment.axis === 'vertical' && Math.min(segment.y1, segment.y2) <= minRow && Math.max(segment.y1, segment.y2) >= maxRow) {
        return { ...segment, y1: minRow - amount, y2: maxRow + amount, kind: 'extended' };
      }
      return segment;
    });
  }
  return segments;
}

export { segmentToCanvasSegment };
export type { GridFrame };
