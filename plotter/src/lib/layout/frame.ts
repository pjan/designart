import type { AABB, Rect, Vec2 } from '$lib/geometry';
import type { GridCoord, GridFrame, GridFrameOptions, GridRect, LayoutRect, LayoutSegment } from './types.ts';
import { assertGridRect } from './rect.ts';

function assertPositive(value: number, name: string): void {
  if (!Number.isFinite(value) || value <= 0) throw new Error(`${name} must be positive`);
}

function alignMargin(available: number, align: 'start' | 'center' | 'end' | undefined): number {
  if (align === 'start') return 0;
  if (align === 'end') return available;
  return available * 0.5;
}

export function createGridFrame(options: GridFrameOptions): GridFrame {
  const { bounds } = options;
  assertPositive(bounds.width, 'bounds.width');
  assertPositive(bounds.height, 'bounds.height');

  const hasCounts = options.columns !== undefined || options.rows !== undefined;
  const mode = options.mode ?? (hasCounts ? 'stretchToCellCount' : 'fitByCellSize');
  const originCol = options.originCol ?? 0;
  const originRow = options.originRow ?? 0;

  if (hasCounts && (options.columns === undefined || options.rows === undefined)) {
    throw new Error('columns and rows must be supplied together');
  }

  if (mode === 'fitByCellSize') {
    assertPositive(options.cellSize ?? 0, 'cellSize');
    const cellSize = options.cellSize ?? 1;
    const columns = Math.max(1, Math.floor(bounds.width / cellSize));
    const rows = Math.max(1, Math.floor(bounds.height / cellSize));
    const usedWidth = columns * cellSize;
    const usedHeight = rows * cellSize;
    return {
      columns,
      rows,
      originCol,
      originRow,
      bounds: { ...bounds },
      marginX: alignMargin(bounds.width - usedWidth, options.alignX),
      marginY: alignMargin(bounds.height - usedHeight, options.alignY),
      cellWidth: cellSize,
      cellHeight: cellSize,
      mode,
    };
  }

  const columns = options.columns ?? 0;
  const rows = options.rows ?? 0;
  if (!Number.isInteger(columns) || columns <= 0 || !Number.isInteger(rows) || rows <= 0) {
    throw new Error('columns and rows must be positive integers');
  }

  const cellWidth = bounds.width / columns;
  const cellHeight = bounds.height / rows;
  if (options.cellSize !== undefined && Math.abs(options.cellSize - Math.min(cellWidth, cellHeight)) > 1e-9) {
    throw new Error('cellSize conflicts with columns/rows in stretchToCellCount mode');
  }

  return {
    columns,
    rows,
    originCol,
    originRow,
    bounds: { ...bounds },
    marginX: 0,
    marginY: 0,
    cellWidth,
    cellHeight,
    mode,
  };
}

export function gridToCanvasPoint(frame: GridFrame, coord: GridCoord): Vec2 {
  return {
    x: frame.bounds.x + frame.marginX + (coord.col - frame.originCol) * frame.cellWidth,
    y: frame.bounds.y + frame.marginY + (coord.row - frame.originRow) * frame.cellHeight,
  };
}

export function gridCellCenter(frame: GridFrame, coord: GridCoord): Vec2 {
  return gridToCanvasPoint(frame, { col: coord.col + 0.5, row: coord.row + 0.5 });
}

export function gridRectToRect(frame: GridFrame, rect: GridRect): LayoutRect {
  assertGridRect(rect);
  const topLeft = gridToCanvasPoint(frame, rect);
  return {
    x: topLeft.x,
    y: topLeft.y,
    width: rect.columns * frame.cellWidth,
    height: rect.rows * frame.cellHeight,
    id: rect.id,
    role: rect.role,
    source: rect,
  };
}

export function rectToGridRect(frame: GridFrame, rect: Rect, mode: 'floor' | 'ceil' | 'round' = 'round'): GridRect {
  const apply = mode === 'floor' ? Math.floor : mode === 'ceil' ? Math.ceil : Math.round;
  const localX = (rect.x - frame.bounds.x - frame.marginX) / frame.cellWidth + frame.originCol;
  const localY = (rect.y - frame.bounds.y - frame.marginY) / frame.cellHeight + frame.originRow;
  return {
    col: apply(localX),
    row: apply(localY),
    columns: Math.max(1, apply(rect.width / frame.cellWidth)),
    rows: Math.max(1, apply(rect.height / frame.cellHeight)),
  };
}

export function gridBounds(frame: GridFrame): AABB {
  const min = gridToCanvasPoint(frame, { col: frame.originCol, row: frame.originRow });
  const max = gridToCanvasPoint(frame, {
    col: frame.originCol + frame.columns,
    row: frame.originRow + frame.rows,
  });
  return { minX: min.x, minY: min.y, maxX: max.x, maxY: max.y };
}

export function segmentToCanvasSegment(frame: GridFrame, segment: LayoutSegment): LayoutSegment {
  const a = gridToCanvasPoint(frame, { col: segment.x1, row: segment.y1 });
  const b = gridToCanvasPoint(frame, { col: segment.x2, row: segment.y2 });
  return { ...segment, x1: a.x, y1: a.y, x2: b.x, y2: b.y };
}
