import type {
  GridCoord,
  GridOccupancy,
  GridWalkSegment,
  LayoutSegment,
  MarkSegmentsOccupiedOptions,
} from './types.ts';
import { cloneGridOccupancy, occupancyIndex } from './occupancy.ts';

function assertAxisAligned(segment: GridWalkSegment): void {
  if (segment.from.col !== segment.to.col && segment.from.row !== segment.to.row) {
    throw new Error('grid walk segments must be axis-aligned');
  }
}

export function cellsTouchedBySegment(
  segment: GridWalkSegment,
  options: { readonly includeEndpoints?: boolean } = {},
): readonly GridCoord[] {
  assertAxisAligned(segment);
  const includeEndpoints = options.includeEndpoints ?? true;
  const cells: GridCoord[] = [];
  const dc = Math.sign(segment.to.col - segment.from.col);
  const dr = Math.sign(segment.to.row - segment.from.row);
  const length = Math.max(Math.abs(segment.to.col - segment.from.col), Math.abs(segment.to.row - segment.from.row));

  for (let step = 0; step <= length; step++) {
    if (!includeEndpoints && (step === 0 || step === length)) continue;
    cells.push({
      col: segment.from.col + dc * step,
      row: segment.from.row + dr * step,
    });
  }

  return cells;
}

export function markSegmentsOccupied(
  grid: GridOccupancy,
  segments: readonly GridWalkSegment[],
  options: MarkSegmentsOccupiedOptions = {},
): GridOccupancy {
  const value = options.value ?? 1;
  const strokeRadiusCells = Math.max(0, Math.floor(options.strokeRadiusCells ?? 0));
  const next = cloneGridOccupancy(grid);

  for (const segment of segments) {
    const cells = cellsTouchedBySegment(segment, { includeEndpoints: options.includeEndpoints });
    for (const cell of cells) {
      if (options.mode === 'rectStroke' && strokeRadiusCells > 0) {
        for (let row = cell.row - strokeRadiusCells; row <= cell.row + strokeRadiusCells; row++) {
          for (let col = cell.col - strokeRadiusCells; col <= cell.col + strokeRadiusCells; col++) {
            const index = occupancyIndex(next, { col, row });
            if (index !== null) next.values[index] = value;
          }
        }
      } else {
        const index = occupancyIndex(next, cell);
        if (index !== null) next.values[index] = value;
      }
    }
  }

  return next;
}

export function gridWalkSegmentToLayoutSegment(segment: GridWalkSegment): LayoutSegment {
  assertAxisAligned(segment);
  return {
    x1: segment.from.col + 0.5,
    y1: segment.from.row + 0.5,
    x2: segment.to.col + 0.5,
    y2: segment.to.row + 0.5,
    axis: segment.from.row === segment.to.row ? 'horizontal' : 'vertical',
    kind: 'interior',
  };
}
