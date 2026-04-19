export interface GridMetrics {
  cellSize: number;
  columns: number;
  rows: number;
  marginX: number;
  marginY: number;
  cellWidthPx: number;
  cellHeightPx: number;
}

export function createGridMetrics(width: number, height: number, cellSize: number): GridMetrics {
  const columns = width / cellSize;
  const rows = height / cellSize;
  return {
    cellSize,
    columns,
    rows,
    marginX: (width % cellSize) / 2,
    marginY: (height % cellSize) / 2,
    cellWidthPx: width / columns,
    cellHeightPx: height / rows,
  };
}

export function gridWidthToPx(grid: GridMetrics, cells: number): number {
  return cells * grid.cellWidthPx;
}

export function gridHeightToPx(grid: GridMetrics, cells: number): number {
  return cells * grid.cellHeightPx;
}

export function gridXToPx(grid: GridMetrics, gridX: number): number {
  return gridWidthToPx(grid, gridX) + grid.marginX;
}

export function gridYToPx(grid: GridMetrics, gridY: number): number {
  return gridHeightToPx(grid, gridY) + grid.marginY;
}

export function gridCellCenterPx(
  grid: GridMetrics,
  point: [number, number],
): [number, number] {
  return [
    gridXToPx(grid, point[0]) + gridWidthToPx(grid, 0.5),
    gridYToPx(grid, point[1]) + gridHeightToPx(grid, 0.5),
  ];
}
