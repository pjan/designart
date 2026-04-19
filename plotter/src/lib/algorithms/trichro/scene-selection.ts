import { ALL_DIRECTIONS, directionVector, pointInPolygon, type PolygonFace } from './geometry.ts';
import { gridXToPx, gridYToPx, type GridMetrics } from './grid-math.ts';

const GRID_SAMPLE_OFFSETS = ALL_DIRECTIONS.map((direction) => directionVector(direction, 0.3));

export function gridCellHasPolygonSample(
  polygon: PolygonFace,
  grid: GridMetrics,
  gridX: number,
  gridY: number,
): boolean {
  for (const [dx, dy] of GRID_SAMPLE_OFFSETS) {
    const sampleX = gridXToPx(grid, gridX + dx);
    const sampleY = gridYToPx(grid, gridY + dy);
    if (pointInPolygon([sampleX, sampleY], polygon.points)) {
      return true;
    }
  }
  return false;
}

export function rectHasPolygonSample(
  polygon: PolygonFace,
  grid: GridMetrics,
  startX: number,
  startY: number,
  width: number,
  height: number,
): boolean {
  for (let row = 0; row < height; row += 1) {
    for (let column = 0; column < width; column += 1) {
      if (gridCellHasPolygonSample(polygon, grid, startX + column, startY + row)) {
        return true;
      }
    }
  }
  return false;
}
