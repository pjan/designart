import { GRID_DIRECTIONS_4, GRID_DIRECTIONS_8 } from './constants.ts';
import type { GridCoord, GridDirection8, GridNeighborMode } from './types.ts';

const OFFSETS: Record<GridDirection8, GridCoord> = {
  up: { col: 0, row: -1 },
  upRight: { col: 1, row: -1 },
  right: { col: 1, row: 0 },
  downRight: { col: 1, row: 1 },
  down: { col: 0, row: 1 },
  downLeft: { col: -1, row: 1 },
  left: { col: -1, row: 0 },
  upLeft: { col: -1, row: -1 },
};

const OPPOSITE: Record<GridDirection8, GridDirection8> = {
  up: 'down',
  upRight: 'downLeft',
  right: 'left',
  downRight: 'upLeft',
  down: 'up',
  downLeft: 'upRight',
  left: 'right',
  upLeft: 'downRight',
};

export function directionOffset(direction: GridDirection8, distance = 1): GridCoord {
  const offset = OFFSETS[direction];
  return { col: offset.col * distance, row: offset.row * distance };
}

export function neighborCoord(coord: GridCoord, direction: GridDirection8, distance = 1): GridCoord {
  const offset = directionOffset(direction, distance);
  return { col: coord.col + offset.col, row: coord.row + offset.row };
}

export function gridNeighbors(coord: GridCoord, mode: GridNeighborMode = '4'): readonly GridCoord[] {
  const directions = mode === '4' ? GRID_DIRECTIONS_4 : GRID_DIRECTIONS_8;
  return directions.map((direction) => neighborCoord(coord, direction));
}

export function oppositeDirection(direction: GridDirection8): GridDirection8 {
  return OPPOSITE[direction];
}

export function directionBetween(from: GridCoord, to: GridCoord): GridDirection8 | undefined {
  const dc = Math.sign(to.col - from.col);
  const dr = Math.sign(to.row - from.row);
  return GRID_DIRECTIONS_8.find((direction) => {
    const offset = OFFSETS[direction];
    return offset.col === dc && offset.row === dr;
  });
}
