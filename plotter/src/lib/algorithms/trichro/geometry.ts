import {
  gridCellCenterPx,
  gridHeightToPx,
  gridWidthToPx,
  gridXToPx,
  gridYToPx,
  type GridMetrics,
} from './grid-math.ts';

export const ALL_DIRECTIONS = [
  'up',
  'down',
  'left',
  'right',
  'upLeft',
  'upRight',
  'downLeft',
  'downRight',
] as const;

export const DIAGONAL_DIRECTIONS = [
  'downRight',
  'downLeft',
  'upLeft',
  'upRight',
] as const;

export type DirectionName = (typeof ALL_DIRECTIONS)[number];
export type DiagonalDirectionName = (typeof DIAGONAL_DIRECTIONS)[number];
export type PolygonLabel = DirectionName | 'front' | 'bg';

export interface PolygonFace {
  label: PolygonLabel;
  points: Array<[number, number]>;
  detail?: number;
}

export interface GridOccupancySnapshot {
  emptyCells: Array<[number, number]>;
  occupiedCache: Map<string, true>;
  processedPolygonCount: number;
}

export const EXTRUSION_FACES_BY_DIRECTION: Record<DirectionName, DirectionName[]> = {
  up: ['up', 'upLeft', 'upRight'],
  down: ['down', 'downLeft', 'downRight'],
  left: ['left', 'upLeft', 'downLeft'],
  right: ['right', 'upRight', 'downRight'],
  upLeft: ['up', 'upLeft', 'left'],
  upRight: ['up', 'upRight', 'right'],
  downLeft: ['down', 'left', 'downLeft'],
  downRight: ['down', 'right', 'downRight'],
};

export function directionVector(direction: DirectionName, amount: number): [number, number] {
  switch (direction) {
    case 'up':
      return [0, -amount];
    case 'down':
      return [0, amount];
    case 'left':
      return [-amount, 0];
    case 'right':
      return [amount, 0];
    case 'upLeft':
      return [-amount, -amount];
    case 'upRight':
      return [amount, -amount];
    case 'downLeft':
      return [-amount, amount];
    case 'downRight':
      return [amount, amount];
  }
}

export function polygonCentroid(points: Array<[number, number]>): [number, number] {
  const total = points.reduce(
    (acc, point) => [acc[0] + point[0], acc[1] + point[1]] as [number, number],
    [0, 0],
  );
  return [total[0] / points.length, total[1] / points.length];
}

export function polygonArea(points: Array<[number, number]>): number {
  let area = 0;
  for (let index = 0; index < points.length; index += 1) {
    const start = points[index];
    const end = points[(index + 1) % points.length];
    if (!start || !end) {
      continue;
    }
    const [x1, y1] = start;
    const [x2, y2] = end;
    area += x1 * y2 - x2 * y1;
  }
  return Math.abs(area) / 2;
}

export function pointInPolygon(
  point: [number, number],
  polygon: Array<[number, number]>,
): boolean {
  const [x, y] = point;
  let inside = false;
  for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index++) {
    const current = polygon[index];
    const prior = polygon[previous];
    if (!current || !prior) {
      continue;
    }
    const [x1, y1] = current;
    const [x2, y2] = prior;
    if (y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1) {
      inside = !inside;
    }
  }
  return inside;
}

export function translatePolygon(
  points: Array<[number, number]>,
  direction: DirectionName,
  amount: number,
  grid: GridMetrics,
): Array<[number, number]> {
  const [dx, dy] = directionVector(direction, amount * grid.cellSize);
  return points.map(([x, y]) => [x + dx, y + dy]);
}

function vectorLength([x, y]: [number, number]): number {
  return Math.hypot(x, y);
}

function findEdgesFacingDirection(
  points: Array<[number, number]>,
  direction: DirectionName,
): Array<[[number, number], [number, number]]> {
  const directionVec = directionVector(direction, 1);
  const firstPoint = points[0];
  if (!firstPoint) {
    return [];
  }
  const edges: Array<[[number, number], [number, number]]> = points.map((point, index) => [
    point,
    points[index + 1] ?? firstPoint,
  ]);
  return edges.filter(([start, end]) => {
      const edge: [number, number] = [end[0] - start[0], end[1] - start[1]];
      const normal: [number, number] = [edge[1], -edge[0]];
      const dot = directionVec[0] * normal[0] + directionVec[1] * normal[1];
      const length = vectorLength(directionVec) * vectorLength(normal);
      const angle = Math.acos(Math.max(-1, Math.min(1, dot / length)));
      return angle <= 0.7;
    });
}

export function extrudePolygonFaces(
  points: Array<[number, number]>,
  extrusionDirection: DirectionName,
  extrusionLength: number,
  grid: GridMetrics,
): PolygonFace[] {
  const labels = EXTRUSION_FACES_BY_DIRECTION[extrusionDirection];
  const edgesByDirection = Object.fromEntries(
    ALL_DIRECTIONS.map((direction) => [direction, findEdgesFacingDirection(points, direction)]),
  ) as Record<DirectionName, Array<[[number, number], [number, number]]>>;

  const polygons: PolygonFace[] = [];
  for (const label of labels) {
    for (const edge of edgesByDirection[label]) {
      const translated = translatePolygon(edge, extrusionDirection, extrusionLength, grid).reverse();
      const polygon = [...edge, ...translated];
      if (polygonArea(polygon) > 0.3) {
        polygons.push({
          label,
          points: polygon,
        });
      }
    }
  }
  return polygons;
}

export function buildBoxFrontFace(
  grid: GridMetrics,
  gridX: number,
  gridY: number,
  gridWidth: number,
  gridHeight: number,
  skewX = 0,
  skewY = 0,
): PolygonFace {
  const left = gridXToPx(grid, gridX);
  const top = gridYToPx(grid, gridY);
  const widthPx = gridWidthToPx(grid, gridWidth);
  const heightPx = gridHeightToPx(grid, gridHeight);
  const xOffset = (widthPx / 2) * skewX;
  const yOffset = (heightPx / 2) * skewY;

  return {
    label: 'front',
    points: [
      [left + xOffset, top + yOffset],
      [left + xOffset + widthPx, top - yOffset],
      [left - xOffset + widthPx, top - yOffset + heightPx],
      [left - xOffset, top + yOffset + heightPx],
    ],
  };
}

export function buildCutCornerFrontFace(
  grid: GridMetrics,
  gridX: number,
  gridY: number,
  gridWidth: number,
  gridHeight: number,
  removedCorner: DiagonalDirectionName = 'upLeft',
): PolygonFace {
  const polygon = buildBoxFrontFace(grid, gridX, gridY, gridWidth, gridHeight);
  const cornerIndex = DIAGONAL_DIRECTIONS.indexOf(removedCorner);
  polygon.points.splice(cornerIndex, 1);
  return polygon;
}

export function buildSteppedFrontFace(
  grid: GridMetrics,
  gridOrigin: [number, number],
  gridWidth = 2,
  gridHeight = 1,
  stepCount = 3,
  stepDirection: DiagonalDirectionName = 'downRight',
): PolygonFace {
  let polygon: Array<[number, number]> = [];
  const [gridX, gridY] = gridOrigin;
  let cursorX = gridXToPx(grid, gridX);
  let cursorY = gridYToPx(grid, gridY);
  let widthPx = gridWidthToPx(grid, gridWidth);
  const heightPx = gridHeightToPx(grid, gridHeight);
  const pointsLeft = stepDirection.endsWith('Left');
  const pointsUp = stepDirection.startsWith('up');
  const pointsUpRight = !pointsLeft && pointsUp;
  const pointsUpLeft = pointsLeft && pointsUp;
  let totalHorizontalShift = 0;

  if ((pointsLeft && !pointsUpLeft) || pointsUpRight) {
    widthPx = -widthPx;
  }

  for (let stepIndex = 0; stepIndex < stepCount; stepIndex += 1) {
    polygon.push([cursorX, cursorY]);
    const horizontalStep = stepIndex === 0 ? widthPx : widthPx / 2;
    totalHorizontalShift += horizontalStep;
    cursorX += horizontalStep;
    polygon.push([cursorX, cursorY]);
    cursorY += heightPx;
    polygon.push([cursorX, cursorY]);
  }

  for (let stepIndex = 0; stepIndex < stepCount; stepIndex += 1) {
    cursorX -= stepIndex === 0 ? widthPx : widthPx / 2;
    polygon.push([cursorX, cursorY]);
    cursorY -= heightPx;
    polygon.push([cursorX, cursorY]);
  }

  if ((pointsLeft && !pointsUpLeft) || pointsUpRight) {
    polygon = polygon.reverse();
  }
  if (pointsUp || pointsUpRight) {
    polygon = translatePolygon(polygon, 'up', gridHeight * (stepCount - 1), grid);
    polygon = translatePolygon(polygon, 'left', totalHorizontalShift / grid.cellWidthPx, grid);
  }

  return {
    label: 'front',
    points: polygon,
  };
}

export function collectEmptyGridCells(
  polygonGroups: PolygonFace[][],
  grid: GridMetrics,
  previousSnapshot?: Pick<GridOccupancySnapshot, 'occupiedCache' | 'processedPolygonCount'>,
): GridOccupancySnapshot {
  const emptyCells: Array<[number, number]> = [];
  const occupiedCache = new Map(previousSnapshot?.occupiedCache ?? []);
  const sampleOffsets = ALL_DIRECTIONS.map((direction) => directionVector(direction, 0.3));
  const polygons = polygonGroups.flat();
  const processedPolygonCount = previousSnapshot?.processedPolygonCount ?? 0;
  const pendingPolygons = polygons.slice(processedPolygonCount);

  for (let gridX = -2; gridX < grid.columns + 2; gridX += 1) {
    for (let gridY = -2; gridY < grid.rows + 2; gridY += 1) {
      const key = `${gridX}:${gridY}`;
      let occupied = occupiedCache.has(key);
      if (!occupied) {
        for (const polygon of pendingPolygons) {
          let hitCount = 0;
          for (const [dx, dy] of sampleOffsets) {
            if (pointInPolygon(gridCellCenterPx(grid, [gridX + dx, gridY + dy]), polygon.points)) {
              hitCount += 1;
            }
          }
          if (hitCount === sampleOffsets.length) {
            occupied = true;
            occupiedCache.set(key, true);
            break;
          }
        }
      }
      if (!occupied) {
        emptyCells.push([gridX, gridY]);
      }
    }
  }

  return {
    emptyCells,
    occupiedCache,
    processedPolygonCount: polygons.length,
  };
}

export function collectFrontierCells(
  grid: GridMetrics,
  occupiedCache: Map<string, true>,
): Array<{ pt: [number, number]; dir: DirectionName }> {
  const frontier: Array<{ pt: [number, number]; dir: DirectionName }> = [];
  const isEmpty = (gridX: number, gridY: number) =>
    gridX >= -2 &&
    gridY >= -2 &&
    gridX < grid.columns + 2 &&
    gridY < grid.rows + 2 &&
    !occupiedCache.get(`${gridX}:${gridY}`);

  for (let gridX = -2; gridX < grid.columns + 2; gridX += 1) {
    for (let gridY = -2; gridY < grid.rows + 2; gridY += 1) {
      if (isEmpty(gridX, gridY)) continue;
      for (const direction of ALL_DIRECTIONS) {
        const [dx, dy] = directionVector(direction, 1);
        if (isEmpty(gridX + dx, gridY + dy)) {
          frontier.push({
            pt: [gridX + dx, gridY + dy],
            dir: direction,
          });
          break;
        }
      }
    }
  }

  return frontier;
}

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
