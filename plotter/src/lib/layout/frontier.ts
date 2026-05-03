import { GRID_DIRECTIONS_4, GRID_DIRECTIONS_8 } from './constants.ts';
import { neighborCoord } from './directions.ts';
import { getCell, occupancySnapshot } from './occupancy.ts';
import type { FrontierCell, FrontierOptions, GridCoord, GridOccupancy } from './types.ts';

function coordKey(coord: GridCoord): string {
  return `${coord.col},${coord.row}`;
}

export function collectFrontierCells(
  occupancy: GridOccupancy,
  options: FrontierOptions = {},
): readonly FrontierCell[] {
  const directions = options.mode === '8' ? GRID_DIRECTIONS_8 : GRID_DIRECTIONS_4;
  const seen = new Set<string>();
  const out: FrontierCell[] = [];
  const padding = options.boundsPadding ?? 0;
  const minCol = occupancy.originCol - padding;
  const minRow = occupancy.originRow - padding;
  const maxCol = occupancy.originCol + occupancy.columns + padding - 1;
  const maxRow = occupancy.originRow + occupancy.rows + padding - 1;

  for (const from of occupancySnapshot(occupancy).occupiedCells) {
    for (const direction of directions) {
      const coord = neighborCoord(from, direction);
      const value = getCell(occupancy, coord);
      if (value === 1) continue;
      if (value === null && !options.includeOutside) continue;
      if (coord.col < minCol || coord.col > maxCol || coord.row < minRow || coord.row > maxRow) continue;
      const key = coordKey(coord);
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ coord, from, direction });
    }
  }
  return out;
}

export function collectBoundaryCells(
  occupancy: GridOccupancy,
  options: FrontierOptions = {},
): readonly GridCoord[] {
  const directions = options.mode === '8' ? GRID_DIRECTIONS_8 : GRID_DIRECTIONS_4;
  const out: GridCoord[] = [];
  for (const coord of occupancySnapshot(occupancy).occupiedCells) {
    if (directions.some((direction) => getCell(occupancy, neighborCoord(coord, direction)) !== 1)) {
      out.push(coord);
    }
  }
  return out;
}
